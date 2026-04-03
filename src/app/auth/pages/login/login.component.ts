import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  submitted = false;
  loading = false;
  demoMessage: string | null = null; // reused as server message

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [true]
  });

  onSubmit(): void {
    this.submitted = true;
    this.demoMessage = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, password, remember } = this.form.getRawValue();
    this.loading = true;
    this.auth
      .login({ username, password }, remember)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (session) => {
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//')) {
            void this.router.navigateByUrl(returnUrl);
            return;
          }
          const target = session.role === 'ADMIN' ? '/admin' : '/';
          void this.router.navigateByUrl(target);
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.statusText ||
            'Login failed';
          this.demoMessage = String(msg);
        }
      });
  }
}
