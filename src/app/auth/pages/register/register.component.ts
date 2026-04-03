import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

function passwordMatchGroupValidator(g: AbstractControl): ValidationErrors | null {
  const password = g.get('password')?.value;
  const confirmPassword = g.get('confirmPassword')?.value;
  if (confirmPassword === '' || confirmPassword == null) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  submitted = false;
  loading = false;
  demoMessage: string | null = null; // reused as server message

  readonly form = this.fb.nonNullable.group(
    {
      displayName: ['', [Validators.maxLength(80)]],
      username: ['', [Validators.required, Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      acceptTerms: [false, Validators.requiredTrue]
    },
    { validators: passwordMatchGroupValidator }
  );

  onSubmit(): void {
    this.submitted = true;
    this.demoMessage = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, email, password } = this.form.getRawValue();
    this.loading = true;
    this.auth
      .register({ username, email, password })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          // Auto-login after registration for better UX.
          this.loading = true;
          this.auth
            .login({ username, password }, true)
            .pipe(finalize(() => (this.loading = false)))
            .subscribe({
              next: (session) => {
                const target = session.role === 'ADMIN' ? '/admin' : '/';
                this.router.navigateByUrl(target);
              },
              error: () => {
                this.router.navigateByUrl('/login');
              }
            });
        },
        error: (err) => {
          const msg =
            err?.error?.message ||
            err?.statusText ||
            'Registration failed';
          this.demoMessage = String(msg);
        }
      });
  }
}
