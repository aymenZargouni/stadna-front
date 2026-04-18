import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { StadnaNotification } from '../models/notification.model';
import { ChatService } from './chat.service';
import { AuthService } from '../../auth/services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly apiBase = 'http://localhost:8081/api/notifications';
  
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();
  
  private notificationsSubject = new BehaviorSubject<StadnaNotification[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();

  constructor(
    private http: HttpClient,
    private chatService: ChatService,
    private authService: AuthService
  ) {
    // Listen for real-time notifications via Chat WebSocket
    this.chatService.messages$.subscribe((msg: any) => {
      if (msg.type === 'notification') {
        this.handleRealtimeNotification(msg.content);
      }
    });

    // Auto-fetch initial state if logged in
    this.authService.session$.subscribe(session => {
      if (session) {
        this.fetchUnreadCount(session.userId);
        this.fetchNotifications(session.userId);
      } else {
        this.unreadCountSubject.next(0);
        this.notificationsSubject.next([]);
      }
    });
  }

  fetchNotifications(userId: number): void {
    this.http.get<StadnaNotification[]>(`${this.apiBase}/user/${userId}`).subscribe(notifications => {
      this.notificationsSubject.next(notifications);
    });
  }

  fetchUnreadCount(userId: number): void {
    this.http.get<number>(`${this.apiBase}/user/${userId}/unread-count`).subscribe(count => {
      this.unreadCountSubject.next(count);
    });
  }

  markAsRead(notificationId: number): void {
    this.http.post(`${this.apiBase}/${notificationId}/read`, {}).subscribe(() => {
      const current = this.notificationsSubject.value;
      const updated = current.map(n => n.id === notificationId ? { ...n, isRead: true } : n);
      this.notificationsSubject.next(updated);
      this.updateUnreadCountLocally();
    });
  }

  markAllAsRead(userId: number): void {
    this.http.post(`${this.apiBase}/user/${userId}/read-all`, {}).subscribe(() => {
      const current = this.notificationsSubject.value;
      const updated = current.map(n => ({ ...n, isRead: true }));
      this.notificationsSubject.next(updated);
      this.unreadCountSubject.next(0);
    });
  }

  private handleRealtimeNotification(notification: StadnaNotification): void {
    const current = this.notificationsSubject.value;
    this.notificationsSubject.next([notification, ...current]);
    this.unreadCountSubject.next(this.unreadCountSubject.value + 1);

    // Provide browser notification if permission granted
    if ('Notification' in window && window.Notification.permission === 'granted') {
      new window.Notification('Stadna', {
        body: notification.content,
        icon: '/favicon.ico'
      });
    }
  }

  private updateUnreadCountLocally(): void {
    const count = this.notificationsSubject.value.filter(n => !n.isRead).length;
    this.unreadCountSubject.next(count);
  }

  public requestPermission(): void {
    if ('Notification' in window) {
      window.Notification.requestPermission();
    }
  }
}
