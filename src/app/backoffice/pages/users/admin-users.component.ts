import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { RegisteredUser, RegisteredUserService } from '../../../shared/services/registered-user.service';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css'
})
export class AdminUsersComponent implements OnInit {
  private readonly usersApi = inject(RegisteredUserService);
  private readonly auth = inject(AuthService);

  users: RegisteredUser[] = [];
  loading = false;
  error: string | null = null;
  togglingId: number | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.usersApi
      .getAll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          this.users = [...list].sort((a, b) => a.id - b.id);
        },
        error: (err) => {
          this.error = httpErrorMessage(err, 'Failed to load users.');
        }
      });
  }

  accessDetail(u: RegisteredUser): string {
    if (!u.blocked) return '';
    if (u.blockReason === 'PASSWORD_ATTEMPTS') {
      return 'Too many wrong passwords';
    }
    if (u.blockReason === 'ADMIN') {
      return 'Blocked by admin';
    }
    return 'Blocked';
  }

  roleLabel(role: RegisteredUser['role']): string {
    switch (role) {
      case 'ADMIN':
        return 'Admin';
      case 'STADIUM_OWNER':
        return 'Stadium owner';
      case 'MODERATOR':
        return 'Moderator';
      default:
        return 'User';
    }
  }

  roleBadgeClass(role: RegisteredUser['role']): string {
    switch (role) {
      case 'ADMIN':
        return 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/25';
      case 'STADIUM_OWNER':
        return 'bg-amber-500/20 text-amber-100 ring-amber-400/25';
      case 'MODERATOR':
        return 'bg-sky-500/20 text-sky-200 ring-sky-400/25';
      default:
        return 'bg-white/10 text-slate-200 ring-white/10';
    }
  }

  currentUsername(): string | null {
    return this.auth.session?.username?.trim() || null;
  }

  canToggleBlock(u: RegisteredUser): boolean {
    const me = this.currentUsername();
    if (!me) return true;
    return u.username.toLowerCase() !== me.toLowerCase();
  }

  toggleBlocked(u: RegisteredUser, blocked: boolean): void {
    if (!this.canToggleBlock(u)) return;
    if (blocked && !window.confirm(`Block "${u.username}"? They will not be able to sign in or use the API.`)) {
      return;
    }
    this.togglingId = u.id;
    this.error = null;
    this.usersApi
      .setBlocked(u.id, blocked)
      .pipe(finalize(() => (this.togglingId = null)))
      .subscribe({
        next: (updated) => {
          this.users = this.users.map((row) => (row.id === updated.id ? { ...row, ...updated } : row));
        },
        error: (err) => {
          this.error = httpErrorMessage(err, 'Failed to update user.');
        }
      });
  }
}
