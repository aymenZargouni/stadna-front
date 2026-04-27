import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';
import {
  getPasswordStrength,
  type PasswordStrengthResult
} from '../../../shared/utils/password-strength.util';

function passwordMatchGroupValidator(g: AbstractControl): ValidationErrors | null {
  const password = g.get('password')?.value;
  const confirmPassword = g.get('confirmPassword')?.value;
  if (confirmPassword === '' || confirmPassword == null) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

/** Requires medium or strong (see {@link getPasswordStrength}). Empty defers to {@link Validators.required}. */
function passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
  const raw = control.value;
  if (raw == null || String(raw).length === 0) return null;
  const { level } = getPasswordStrength(String(raw));
  if (level === 'weak') return { passwordTooWeak: true };
  return null;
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
  serverError: string | null = null;

  readonly form = this.fb.nonNullable.group(
    {
      displayName: ['', [Validators.maxLength(80)]],
      username: ['', [Validators.required, Validators.maxLength(60)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), passwordStrengthValidator]],
      confirmPassword: ['', Validators.required],
      acceptTerms: [false, Validators.requiredTrue]
    },
    { validators: passwordMatchGroupValidator }
  );

  passwordStrength(): PasswordStrengthResult {
    return getPasswordStrength(this.form.controls.password.value);
  }

  onSubmit(): void {
    this.submitted = true;
    this.serverError = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const username = raw.username.trim();
    const email = raw.email.trim();
    const password = raw.password;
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
                void this.router.navigateByUrl(target);
              },
              error: (err) => {
                this.serverError =
                  httpErrorMessage(err, 'Account was created but automatic sign-in failed. Please sign in manually.');
              }
            });
        },
        error: (err) => {
          this.serverError = httpErrorMessage(err, 'Registration failed.');
        }
      });
  }
}
