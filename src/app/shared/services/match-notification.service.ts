import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { API_CONFIG } from './api.config';
import { AuthService } from '../../auth/services/auth.service';
import { ChatService } from './chat.service';
import { MatchNotification, MatchNotificationType } from '../models/match-notification.model';

@Injectable({
  providedIn: 'root'
})
export class MatchNotificationService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/notifications`;

  private notifications = new BehaviorSubject<MatchNotification[]>([]);
  notifications$ = this.notifications.asObservable();

  private unreadCount = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadCount.asObservable();

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private chatService: ChatService
  ) {
    this.auth.session$.subscribe(session => {
      if (session) {
        this.loadInitialData(session.userId);
        this.subscribeToRealTime();
      } else {
        this.reset();
      }
    });
  }

  private loadInitialData(userId: number) {
    this.http.get<MatchNotification[]>(`${this.apiUrl}/user-match/${userId}`).subscribe(data => {
      this.notifications.next(data);
    });

    this.http.get<number>(`${this.apiUrl}/user-match/${userId}/unread-count`).subscribe(count => {
      this.unreadCount.next(count);
    });
  }

  private subscribeToRealTime() {
    this.chatService.messages$.subscribe((msg: any) => {
      if (msg.type === 'notification' && msg.content) {
        const notification = msg.content as MatchNotification;
        const current = this.notifications.value;
        
        // Add if not already present (avoid duplicates if WebSocket sends again)
        if (!current.some(n => n.id === notification.id)) {
          this.notifications.next([notification, ...current]);
          this.unreadCount.next(this.unreadCount.value + 1);
        }
      }
    });
  }

  private reset() {
    this.notifications.next([]);
    this.unreadCount.next(0);
  }

  markAsRead(id: number) {
    this.http.post(`${this.apiUrl}/${id}/read`, {}).subscribe(() => {
      const current = this.notifications.value;
      const index = current.findIndex(n => n.id === id);
      if (index !== -1 && !current[index].isRead) {
        current[index].isRead = true;
        this.notifications.next([...current]);
        this.unreadCount.next(Math.max(0, this.unreadCount.value - 1));
      }
    });
  }

  markAllAsRead(userId: number) {
    this.http.post(`${this.apiUrl}/user-match/${userId}/read-all`, {}).subscribe(() => {
      const current = this.notifications.value.map(n => ({ ...n, isRead: true }));
      this.notifications.next(current);
      this.unreadCount.next(0);
    });
  }
}
