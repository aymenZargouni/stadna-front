import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';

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

  faceLoginEnabled = false;
  faceEnrollDescriptor: number[] | null = null;
  faceCaptureError = '';
  faceBusy = false;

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
          this.faceLoginEnabled = me.faceLoginEnabled === true;
        },
        error: (err) => {
          this.message = { kind: 'err', text: httpErrorMessage(err, 'Failed to load profile.') };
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
    const pw = password?.trim() ?? '';
    if (pw.length > 0 && pw.length < 8) {
      this.message = {
        kind: 'err',
        text: 'New password must be at least 8 characters (or leave both password fields empty).'
      };
      return;
    }

    const payload: { username?: string; email?: string; password?: string } = {
      username: username.trim(),
      email: email.trim()
    };

    if (pw.length > 0) {
      payload.password = pw;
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
          this.message = { kind: 'err', text: httpErrorMessage(err, 'Update failed.') };
        }
      });
  }

  onFaceCaptured(descriptor: number[]): void {
    this.faceEnrollDescriptor = descriptor;
    this.faceCaptureError = '';
  }

  onFaceCaptureError(msg: string): void {
    if (msg) this.faceCaptureError = msg;
  }

  saveFaceId(): void {
    if (!this.faceEnrollDescriptor) {
      this.faceCaptureError = 'Capture your face first (Allow camera → Capture face).';
      return;
    }
    this.message = null;
    this.faceBusy = true;
    this.auth
      .enrollFace(this.faceEnrollDescriptor)
      .pipe(finalize(() => (this.faceBusy = false)))
      .subscribe({
        next: () => {
          this.faceLoginEnabled = true;
          this.faceEnrollDescriptor = null;
          this.message = {
            kind: 'ok',
            text: 'Face ID saved. You can sign in with Face ID on the login page.'
          };
        },
        error: (err) => {
          this.message = { kind: 'err', text: httpErrorMessage(err, 'Could not save Face ID.') };
        }
      });
  }

  removeFaceId(): void {
    if (!confirm('Remove Face ID? You will only be able to sign in with your password until you enroll again.')) {
      return;
    }
    this.message = null;
    this.faceBusy = true;
    this.auth
      .removeFaceLogin()
      .pipe(finalize(() => (this.faceBusy = false)))
      .subscribe({
        next: () => {
          this.faceLoginEnabled = false;
          this.faceEnrollDescriptor = null;
          this.message = { kind: 'ok', text: 'Face ID removed.' };
        },
        error: (err) => {
          this.message = { kind: 'err', text: httpErrorMessage(err, 'Could not remove Face ID.') };
        }
      });
  }
}
