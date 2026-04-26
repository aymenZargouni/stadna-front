import { Component, OnInit, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatchNotificationService } from '../../services/match-notification.service';
import { AuthService } from '../../../auth/services/auth.service';
import { MatchNotification } from '../../models/match-notification.model';
import { Observable, filter } from 'rxjs';
import { Router, NavigationEnd } from '@angular/router';

@Component({
  selector: 'app-match-notification',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './match-notification.component.html',
  styleUrls: ['./match-notification.component.css']
})
export class MatchNotificationComponent implements OnInit {
  isOpen = false;
  notifications$: Observable<MatchNotification[]>;
  unreadCount$: Observable<number>;
  userId: number | null = null;
  isVisible = false;

  @ViewChild('container') container!: ElementRef;

  constructor(
    private matchNotificationService: MatchNotificationService,
    private auth: AuthService,
    private router: Router
  ) {
    this.notifications$ = this.matchNotificationService.notifications$;
    this.unreadCount$ = this.matchNotificationService.unreadCount$;
  }

  ngOnInit(): void {
    this.auth.session$.subscribe(session => {
      this.userId = session ? session.userId : null;
      this.checkVisibility();
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.checkVisibility();
    });
  }

  private checkVisibility(): void {
    const url = this.router.url.split('?')[0];
    const isHomePage = url === '/' || url === '';
    const isMatchesPage = url.startsWith('/matches');
    
    this.isVisible = !!this.userId && (isHomePage || isMatchesPage);
  }

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
  }

  markAsRead(id: number, event: MouseEvent): void {
    event.stopPropagation();
    this.matchNotificationService.markAsRead(id);
  }

  markAllAsRead(event: MouseEvent): void {
    event.stopPropagation();
    if (this.userId) {
      this.matchNotificationService.markAllAsRead(this.userId);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen && this.container && !this.container.nativeElement.contains(event.target)) {
      this.isOpen = false;
    }
  }

  getTypeIcon(type: string): string {
    switch (type) {
      case 'CHAT_MESSAGE': return '💬';
      case 'MATCH_STARTING_SOON': return '⚽';
      case 'SYSTEM': return '⚙️';
      default: return '🔔';
    }
  }
}
