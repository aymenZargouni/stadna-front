import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { FantasyGameService } from '../../../../../shared/services/fantasy-game.service';

function finishAfterPublish(group: AbstractControl): ValidationErrors | null {
  const publish = group.get('publishDate')?.value;
  const finish = group.get('finishDate')?.value;
  if (publish && finish && finish <= publish) {
    return { finishBeforePublish: true };
  }
  return null;
}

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

  constructor(
    private fb: FormBuilder,
    private fantasyGameService: FantasyGameService,
    private router: Router
  ) {
    this.form = this.fb.group({
      fantasyGameName: ['', Validators.required],
      tournamentId: ['', [Validators.required, Validators.min(1)]],
      budget: ['', [Validators.required, Validators.min(0)]],
      publishDate: ['', Validators.required],
      finishDate: ['', Validators.required]
    }, { validators: finishAfterPublish });
  }

  ngOnInit(): void {}

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = this.form.errors?.['finishBeforePublish']
        ? 'Finish date must be after publish date'
        : 'Please fill in all required fields correctly';
      this.errorTitle = 'Validation Error';
      this.showErrorModal = true;
      return;
    }

    this.loading = true;
    this.error = null;

    const raw = this.form.value;
    const payload = {
      ...raw,
      publishDate: raw.publishDate ? raw.publishDate.replace('T', 'T').slice(0, 19) : null,
      finishDate: raw.finishDate ? raw.finishDate.replace('T', 'T').slice(0, 19) : null
    };

    this.fantasyGameService.create(payload).subscribe({
      next: () => {
        this.loading = false;
        this.success = true;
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

  get tournamentIdControl() { return this.form.get('tournamentId'); }
  get budgetControl() { return this.form.get('budget'); }
  get publishDateControl() { return this.form.get('publishDate'); }
  get finishDateControl() { return this.form.get('finishDate'); }
}
