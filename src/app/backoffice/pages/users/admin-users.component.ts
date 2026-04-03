import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { RegisteredUser, RegisteredUserService } from '../../../shared/services/registered-user.service';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrl: './admin-users.component.css'
})
export class AdminUsersComponent implements OnInit {
  private readonly usersApi = inject(RegisteredUserService);

  users: RegisteredUser[] = [];
  loading = false;
  error: string | null = null;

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
          const status = err?.status;
          if (status === 403) {
            this.error = 'Forbidden — admin role required to list users.';
          } else {
            const msg = err?.error?.message || err?.statusText || 'Failed to load users';
            this.error = String(msg);
          }
        }
      });
  }

  roleLabel(role: RegisteredUser['role']): string {
    switch (role) {
      case 'ADMIN':
        return 'Admin';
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
      case 'MODERATOR':
        return 'bg-sky-500/20 text-sky-200 ring-sky-400/25';
      default:
        return 'bg-white/10 text-slate-200 ring-white/10';
    }
  }
}
