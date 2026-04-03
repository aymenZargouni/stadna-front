import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FantasyGameService } from '../../../../../shared/services/fantasy-game.service';

@Component({
  selector: 'app-add-fantasy-game',
  standalone: true,
  imports: [CommonModule, HttpClientModule, ReactiveFormsModule],
  templateUrl: './add-fantasy-game.component.html',
  styleUrl: './add-fantasy-game.component.css'
})
export class AddFantasyGameComponent implements OnInit {
  form: FormGroup;
  loading = false;
  error: string | null = null;
  errorTitle = 'Error';
  showErrorModal = false;
  success = false;
  statuses = ['UPCOMING', 'ACTIVE', 'FINISHED'];

  constructor(
    private fb: FormBuilder,
    private fantasyGameService: FantasyGameService,
    private router: Router
  ) {
    this.form = this.fb.group({
      tournamentId: ['', [Validators.required, Validators.min(1)]],
      budget: ['', [Validators.required, Validators.min(0)]],
      status: ['UPCOMING', Validators.required]
    });
  }

  ngOnInit(): void {}

  onSubmit(): void {
    if (this.form.invalid) {
      this.error = 'Please fill in all required fields correctly';
      this.errorTitle = 'Validation Error';
      this.showErrorModal = true;
      return;
    }

    this.loading = true;
    this.error = null;

    const formData = this.form.value;

    this.fantasyGameService.create(formData).subscribe({
      next: (response) => {
        this.loading = false;
        this.success = true;
        // Redirect to games list after 2 seconds
        setTimeout(() => {
          this.router.navigate(['/admin/games/fantasy']);
        }, 2000);
      },
      error: (error) => {
        this.loading = false;
        this.error = error.error?.message || 'Failed to create fantasy game. Please try again.';
        this.errorTitle = 'Creation Failed';
        this.showErrorModal = true;
        console.error('Error creating fantasy game:', error);
      }
    });
  }

  closeErrorModal(): void {
    this.showErrorModal = false;
    this.error = null;
  }

  cancel(): void {
    this.router.navigate(['/admin/games/fantasy']);
  }

  get tournamentIdControl() {
    return this.form.get('tournamentId');
  }

  get budgetControl() {
    return this.form.get('budget');
  }

  get statusControl() {
    return this.form.get('status');
  }
}
