import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  loading = false;
  saving = false;
  message: { kind: 'ok' | 'err'; text: string } | null = null;

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(60)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    password: [''],
    confirmPassword: ['']
  });

  ngOnInit(): void {
    this.loading = true;
    this.auth
      .me()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (me) => {
          this.form.patchValue({
            username: me.username ?? '',
            email: me.email ?? ''
          });
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load profile';
          this.message = { kind: 'err', text: String(msg) };
        }
      });
  }

  save(): void {
    this.message = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, email, password, confirmPassword } = this.form.getRawValue();
    if ((password || confirmPassword) && password !== confirmPassword) {
      this.message = { kind: 'err', text: 'Passwords do not match.' };
      return;
    }

    const payload: { username?: string; email?: string; password?: string } = {
      username: username.trim(),
      email: email.trim()
    };

    if (password && password.trim().length > 0) {
      payload.password = password;
    }

    this.saving = true;
    this.auth
      .updateMe(payload)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: () => {
          this.form.patchValue({ password: '', confirmPassword: '' });
          this.message = { kind: 'ok', text: 'Profile updated.' };
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Update failed';
          this.message = { kind: 'err', text: String(msg) };
        }
      });
  }
}

