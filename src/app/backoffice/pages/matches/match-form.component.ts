import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Match, MatchStatus } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { Tournament } from '../../../shared/models/tournament.model';

@Component({
  selector: 'app-match-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './match-form.component.html',
  styleUrls: ['./match-form.component.css']
})
export class MatchFormComponent {
  @Input() match: Match | null = null;
  @Input() teams: Team[] = [];
  @Input() tournaments: Tournament[] = [];
  @Output() save = new EventEmitter<Match>();
  @Output() cancel = new EventEmitter<void>();

  matchForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.matchForm = this.fb.group({
      homeTeamId: ['', Validators.required],
      awayTeamId: ['', Validators.required],
      matchDate: ['', Validators.required],
      homeScore: [null],
      awayScore: [null],
      status: ['SCHEDULED', Validators.required]
    });

    // Set initial values if editing
    if (this.match) {
      this.matchForm.patchValue({
        ...this.match,
        matchDate: this.formatDateTimeForInput(this.match.matchDate)
      });
    }
  }

  ngOnChanges(): void {
    if (this.match) {
      this.matchForm.patchValue({
        ...this.match,
        matchDate: this.formatDateTimeForInput(this.match.matchDate)
      });
    }
  }

  onSubmit(): void {
    if (this.matchForm.invalid) {
      this.matchForm.markAllAsTouched();
      return;
    }

    const formValue = this.matchForm.value;
    const matchData: Match = {
      ...formValue,
      matchDate: new Date(formValue.matchDate).toISOString()
    };

    // For new matches, ensure status is SCHEDULED and scores are undefined
    if (!this.match) {
      matchData.status = MatchStatus.SCHEDULED;
      matchData.homeScore = undefined;
      matchData.awayScore = undefined;
    }

    this.save.emit(matchData);
  }

  onCancel(): void {
    this.cancel.emit();
  }

  formatDateTimeForInput(dateString: string): string {
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:MM
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.matchForm.get(fieldName);
    return field ? field.invalid && field.touched : false;
  }

  getErrorMessage(fieldName: string): string {
    const field = this.matchForm.get(fieldName);
    if (!field) return '';

    if (field.hasError('required')) {
      return 'This field is required';
    }
    return '';
  }
}
