import { Component, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);

  submitted = false;
  demoMessage: string | null = null;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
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
    // Replace with HttpClient POST to your Spring Security endpoint
    this.demoMessage =
      'Demo: credentials would be sent to your backend. Check the network tab after wiring the API.';
  }
}
