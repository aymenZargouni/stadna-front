import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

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

  submitted = false;
  demoMessage: string | null = null;

  readonly form = this.fb.nonNullable.group(
    {
      displayName: ['', [Validators.maxLength(80)]],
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
    this.demoMessage =
      'Demo: registration payload would POST to your API. Add HttpClient + Spring endpoint next.';
  }
}
