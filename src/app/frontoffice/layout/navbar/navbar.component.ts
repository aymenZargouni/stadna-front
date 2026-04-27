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
  public readonly notificationService = inject(NotificationService);

  @ViewChild('userMenuRoot') userMenuRoot?: ElementRef<HTMLElement>;
  @ViewChild('notificationMenuRoot') notificationMenuRoot?: ElementRef<HTMLElement>;

  readonly session$ = this.auth.session$;
  readonly notifications$ = this.notificationService.notifications$;
  readonly unreadCount$ = this.notificationService.unreadCount$;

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

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  closeNotificationMenu(): void {
    this.notificationMenuOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    // Handle User Menu
    if (this.userMenuOpen) {
      const root = this.userMenuRoot?.nativeElement;
      if (!root?.contains(ev.target as Node)) {
        this.userMenuOpen = false;
      }
    }

    // Handle Notification Menu
    if (this.notificationMenuOpen) {
      const root = this.notificationMenuRoot?.nativeElement;
      if (!root?.contains(ev.target as Node)) {
        this.notificationMenuOpen = false;
      }
    }
  }

  toggleNotificationMenu(ev: MouseEvent): void {
    ev.stopPropagation();
    this.notificationMenuOpen = !this.notificationMenuOpen;
    if (this.notificationMenuOpen) {
      this.userMenuOpen = false;
    }
  }

  markAsRead(id: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.notificationService.markAsRead(id);
  }

  markAllAsRead(userId: number, ev: MouseEvent): void {
    ev.stopPropagation();
    this.notificationService.markAllAsRead(userId);
    this.notificationMenuOpen = false;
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
      case 'MODERATOR':
        return 'Moderator';
      case 'STADIUM_OWNER':
        return 'Stadium Owner';
      default:
        return 'Member';
    }
  }
}
