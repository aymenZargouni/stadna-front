import { Component, ElementRef, HostListener, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/services/auth.service';
import type { UserRole } from '../../../auth/services/auth.models';
import {
  AdminInventoryAlertsService,
  type InventoryAlertsPayload
} from '../../services/admin-inventory-alerts.service';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly inventoryAlerts = inject(AdminInventoryAlertsService);

  @ViewChild('userMenuRoot') userMenuRoot?: ElementRef<HTMLElement>;
  @ViewChild('notifRoot') notifRoot?: ElementRef<HTMLElement>;

  readonly session$ = this.auth.session$;
  readonly inventoryAlerts$ = this.inventoryAlerts.alerts$;

  sidebarOpen = false;
  userMenuOpen = false;
  /** Stock / inventory smart alerts panel */
  notifOpen = false;

  ngOnInit(): void {
    this.inventoryAlerts.startPolling(60_000);
  }

  ngOnDestroy(): void {
    this.inventoryAlerts.stopPolling();
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleUserMenu(ev: MouseEvent): void {
    ev.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
    if (this.userMenuOpen) this.notifOpen = false;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  toggleNotif(ev: MouseEvent): void {
    ev.stopPropagation();
    this.notifOpen = !this.notifOpen;
    if (this.notifOpen) {
      this.userMenuOpen = false;
      this.inventoryAlerts.refresh();
    }
  }

  closeNotif(): void {
    this.notifOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    if (this.userMenuOpen) {
      const root = this.userMenuRoot?.nativeElement;
      if (root?.contains(ev.target as Node)) return;
      this.userMenuOpen = false;
    }
    if (this.notifOpen) {
      const n = this.notifRoot?.nativeElement;
      if (n?.contains(ev.target as Node)) return;
      this.notifOpen = false;
    }
  }

  logout(): void {
    this.closeUserMenu();
    this.closeNotif();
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

  alertTotal(alerts: InventoryAlertsPayload | null): number {
    if (!alerts) return 0;
    return alerts.lowStockCount + alerts.outOfStockCount;
  }
}
