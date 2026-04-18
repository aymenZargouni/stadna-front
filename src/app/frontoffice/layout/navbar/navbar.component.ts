import { Component, ElementRef, HostListener, inject, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import { NotificationService } from '../../../shared/services/notification.service';
import type { UserRole } from '../../../auth/services/auth.models';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);

  @ViewChild('userMenuRoot') userMenuRoot?: ElementRef<HTMLElement>;
  @ViewChild('notificationMenuRoot') notificationMenuRoot?: ElementRef<HTMLElement>;

  readonly session$ = this.auth.session$;
  readonly unreadCount$ = this.notificationService.unreadCount$;
  readonly notifications$ = this.notificationService.notifications$;

  isOpen = false;
  userMenuOpen = false;
  notificationMenuOpen = false;

  toggle(): void {
    this.isOpen = !this.isOpen;
  }

  toggleUserMenu(ev: MouseEvent): void {
    ev.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
    this.notificationMenuOpen = false;
  }

  toggleNotificationMenu(ev: MouseEvent): void {
    ev.stopPropagation();
    this.notificationMenuOpen = !this.notificationMenuOpen;
    this.userMenuOpen = false;
    
    // Auto-request permission on first interaction
    this.notificationService.requestPermission();
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  closeNotificationMenu(): void {
    this.notificationMenuOpen = false;
  }

  markAsRead(id: number): void {
    this.notificationService.markAsRead(id);
  }

  markAllAsRead(): void {
    const session = this.auth.session;
    if (session) {
      this.notificationService.markAllAsRead(session.userId);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    if (this.userMenuOpen) {
      const root = this.userMenuRoot?.nativeElement;
      if (!root?.contains(ev.target as Node)) {
        this.userMenuOpen = false;
      }
    }
    
    if (this.notificationMenuOpen) {
      const root = this.notificationMenuRoot?.nativeElement;
      if (!root?.contains(ev.target as Node)) {
        this.notificationMenuOpen = false;
      }
    }
  }

  logout(): void {
    this.closeUserMenu();
    this.isOpen = false;
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }

  /** Wire to profile route / modal when ready. */
  modifyProfile(): void {
    this.closeUserMenu();
    this.isOpen = false;
    void this.router.navigateByUrl('/profile');
  }

  initials(username: string): string {
    const u = username?.trim() || '?';
    return u.slice(0, 2).toUpperCase();
  }

  roleSubtitle(role: UserRole): string {
    switch (role) {
      case 'ADMIN':
        return 'Administrator';
      case 'STADIUM_OWNER':
        return 'Stadium Owner';
      default:
        return 'Member';
    }
  }
}
