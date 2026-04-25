import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { API_CONFIG } from './api.config';
import { AuthService } from '../../auth/services/auth.service';

export interface AppNotification {
  id: number;
  userId: number;
  content: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/notifications`;
  
  private notifications = new BehaviorSubject<AppNotification[]>([]);
  notifications$ = this.notifications.asObservable();
  
  private unreadCount = new BehaviorSubject<number>(0);
  unreadCount$ = this.unreadCount.asObservable();
  
  private eventSource: EventSource | null = null;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private zone: NgZone
  ) {
    this.auth.session$.subscribe(session => {
      if (session) {
        this.loadInitialData(session.userId);
        this.connectToSse(session.userId);
      } else {
        this.disconnect();
      }
    });
  }

  private loadInitialData(userId: number) {
    this.http.get<AppNotification[]>(`${this.apiUrl}/user/${userId}`).subscribe(data => {
      this.notifications.next(data);
    });
    
    this.http.get<number>(`${this.apiUrl}/user/${userId}/unread-count`).subscribe(count => {
      this.unreadCount.next(count);
    });
  }

  private connectToSse(userId: number) {
    if (this.eventSource) {
      this.eventSource.close();
    }

    this.eventSource = new EventSource(`${this.apiUrl}/stream/${userId}`);

    this.eventSource.addEventListener('NOTIFICATION', (event: any) => {
      this.zone.run(() => {
        const notification: AppNotification = JSON.parse(event.data);
        const current = this.notifications.value;
        this.notifications.next([notification, ...current]);
        this.unreadCount.next(this.unreadCount.value + 1);
      });
    });

    this.eventSource.onerror = (error) => {
      console.error('SSE Error:', error);
      this.eventSource?.close();
      // Reconnect after 5 seconds
      setTimeout(() => this.connectToSse(userId), 5000);
    };
  }

  private disconnect() {
    this.eventSource?.close();
    this.eventSource = null;
    this.notifications.next([]);
    this.unreadCount.next(0);
  }

  markAsRead(id: number) {
    this.http.put(`${this.apiUrl}/${id}/read`, {}).subscribe(() => {
      const current = this.notifications.value;
      const index = current.findIndex(n => n.id === id);
      if (index !== -1 && !current[index].isRead) {
        current[index].isRead = true;
        this.notifications.next([...current]);
        this.unreadCount.next(this.unreadCount.value - 1);
      }
    });
  }

  markAllAsRead(userId: number) {
    this.http.put(`${this.apiUrl}/user/${userId}/read-all`, {}).subscribe(() => {
      const current = this.notifications.value.map(n => ({ ...n, isRead: true }));
      this.notifications.next(current);
      this.unreadCount.next(0);
    });
  }
}
