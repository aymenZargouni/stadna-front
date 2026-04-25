import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import type { AuthSession } from '../../services/auth.models';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';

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
  /** API / network errors only (never use green banner for this). */
  serverError: string | null = null;

  /** 'password' | 'face' */
  mode: 'password' | 'face' = 'password';

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    remember: [true]
  });

  readonly faceForm = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    remember: [true]
  });

  faceDescriptor: number[] | null = null;
  faceCaptureError = '';
  faceSubmitted = false;

  setMode(m: 'password' | 'face'): void {
    this.mode = m;
    this.serverError = null;
    this.faceCaptureError = '';
    this.faceSubmitted = false;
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
    const password = raw.password;
    const remember = raw.remember;
    this.loading = true;
    this.auth
      .login({ username, password }, remember)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (session) => this.afterAuthSuccess(session),
        error: (err) => {
          this.serverError = httpErrorMessage(err, 'Login failed.');
        }
      });
  }

  onFaceSubmit(): void {
    this.faceSubmitted = true;
    this.serverError = null;
    if (this.faceForm.invalid || !this.faceDescriptor) {
      this.faceForm.markAllAsTouched();
      if (!this.faceDescriptor) {
        this.faceCaptureError = 'Capture your face with the button below first.';
      }
      return;
    }

    const username = this.faceForm.controls.username.value.trim();
    const remember = this.faceForm.controls.remember.value;
    this.loading = true;
    this.auth
      .loginWithFace({ username, descriptor: this.faceDescriptor }, remember)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (session) => this.afterAuthSuccess(session),
        error: (err) => {
          this.serverError = httpErrorMessage(err, 'Face login failed.');
        }
      });
  }

  onFaceCaptured(descriptor: number[]): void {
    this.faceDescriptor = descriptor;
    this.faceCaptureError = '';
  }

  onFaceCaptureError(msg: string): void {
    if (msg) {
      this.faceCaptureError = msg;
    }
  }

  private afterAuthSuccess(session: AuthSession): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//')) {
      void this.router.navigateByUrl(returnUrl);
      return;
    }
    const target = session.role === 'ADMIN' ? '/admin' : '/';
    void this.router.navigateByUrl(target);
  }
}
