import { Component, ElementRef, HostListener, inject, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import type { UserRole } from '../../../auth/services/auth.models';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  @ViewChild('userMenuRoot') userMenuRoot?: ElementRef<HTMLElement>;

  readonly session$ = this.auth.session$;

  sidebarOpen = false;
  userMenuOpen = false;

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleUserMenu(ev: MouseEvent): void {
    ev.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    if (!this.userMenuOpen) return;
    const root = this.userMenuRoot?.nativeElement;
    if (root?.contains(ev.target as Node)) return;
    this.userMenuOpen = false;
  }

  logout(): void {
    this.closeUserMenu();
    this.closeSidebar();
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }

  modifyProfile(): void {
    this.closeUserMenu();
    this.closeSidebar();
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
