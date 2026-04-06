import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidatorFn } from '@angular/forms';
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
      matchDate: ['', [Validators.required, this.dateValidator()]],
      homeScore: [null],
      awayScore: [null],
      status: ['SCHEDULED', Validators.required]
    }, { validators: this.teamSelectionValidator() });

    // Subscribe to value changes to trigger validation immediately
    this.matchForm.valueChanges.subscribe(() => {
      // Mark form as touched to show validation errors immediately
      if (this.matchForm.get('homeTeamId')?.value && this.matchForm.get('awayTeamId')?.value) {
        this.matchForm.get('homeTeamId')?.markAsTouched();
        this.matchForm.get('awayTeamId')?.markAsTouched();
      }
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
      
      // Mark as touched immediately when editing to show validation errors
      this.matchForm.get('homeTeamId')?.markAsTouched();
      this.matchForm.get('awayTeamId')?.markAsTouched();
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

  // Date validation methods
  dateValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      if (!control.value) return null;
      
      const selectedDate = new Date(control.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of day for comparison
      
      // Debug logging
      console.log('Date Validator Debug:', {
        selectedDate,
        today,
        isPast: selectedDate < today,
        diff: selectedDate.getTime() - today.getTime()
      });
      
      if (selectedDate < today) {
        return { dateInPast: true };
      }
      
      return null;
    };
  }

  // Team selection validation
  teamSelectionValidator(): ValidatorFn {
    return (group: AbstractControl): { [key: string]: any } | null => {
      const homeTeamId = group.get('homeTeamId')?.value;
      const awayTeamId = group.get('awayTeamId')?.value;
      
      // Debug logging
      console.log('Team Selection Validator Debug:', {
        homeTeamId,
        awayTeamId,
        areSame: homeTeamId === awayTeamId && homeTeamId !== null && homeTeamId !== '' && awayTeamId !== null && awayTeamId !== ''
      });
      
      if (!homeTeamId || !awayTeamId || homeTeamId === '' || awayTeamId === '') {
        return null;
      }
      
      if (homeTeamId === awayTeamId) {
        console.log('Same team selection detected!');
        return { sameTeamSelection: true };
      }
      
      return null;
    };
  }

  hasDateValidationError(): boolean {
    const matchDateControl = this.matchForm.get('matchDate');
    const hasError = matchDateControl ? matchDateControl.hasError('dateInPast') : false;
    const matchDateValue = matchDateControl?.value;
    
    // Debug logging
    console.log('Date Validation Debug:', {
      hasError,
      matchDateValue,
      controlValid: matchDateControl?.valid,
      controlErrors: matchDateControl?.errors,
      isTouched: matchDateControl?.touched
    });
    
    // If there's a date validation error, mark the field as touched to show the error
    if (hasError && matchDateControl && !matchDateControl.touched) {
      matchDateControl.markAsTouched();
    }
    
    return hasError;
  }

  getDateValidationError(): string {
    const matchDateControl = this.matchForm.get('matchDate');
    if (!matchDateControl || !matchDateControl.errors) return '';
    
    if (matchDateControl.errors['dateInPast']) {
      return 'Match date must be today or a future date';
    }
    
    return '';
  }

  // Team selection error methods
  hasTeamSelectionError(): boolean {
    const hasError = this.matchForm.hasError('sameTeamSelection');
    const homeTeamId = this.matchForm.get('homeTeamId')?.value;
    const awayTeamId = this.matchForm.get('awayTeamId')?.value;
    const formErrors = this.matchForm.errors;
    
    // Get team names for comparison
    const homeTeam = this.teams.find(t => t.id == homeTeamId);
    const awayTeam = this.teams.find(t => t.id == awayTeamId);
    const homeTeamName = homeTeam?.name;
    const awayTeamName = awayTeam?.name;
    
    // Debug logging - show teams array and selected teams
    console.log('Teams Array Debug:', this.teams);
    console.log('Selected Teams Debug:', {
      homeTeamId,
      awayTeamId,
      homeTeamName,
      awayTeamName
    });
    
    // Check for same team by ID OR by name (to handle duplicate teams)
    const sameTeamById = homeTeamId && awayTeamId && homeTeamId === awayTeamId;
    const sameTeamByName = homeTeamName && awayTeamName && homeTeamName === awayTeamName;
    const hasDuplicateTeam = sameTeamById || sameTeamByName;
    
    console.log('Team Selection Validation Debug:', {
      hasError,
      homeTeamId,
      awayTeamId,
      homeTeamName,
      awayTeamName,
      sameTeamById,
      sameTeamByName,
      hasDuplicateTeam,
      formValid: this.matchForm.valid,
      formErrors: formErrors,
      formErrorsKeys: formErrors ? Object.keys(formErrors) : []
    });
    
    // If there's a validation error, mark the form as touched to show errors
    if ((hasError || hasDuplicateTeam) && !this.matchForm.touched) {
      this.matchForm.markAsTouched();
      this.matchForm.get('homeTeamId')?.markAsTouched();
      this.matchForm.get('awayTeamId')?.markAsTouched();
    }
    
    console.log('Final team selection error result:', hasError || hasDuplicateTeam);
    
    return hasError || hasDuplicateTeam;
  }

  getTeamSelectionError(): string {
    if (this.hasTeamSelectionError()) {
      return 'Home team and away team cannot be the same';
    }
    return '';
  }

  // Field change handler to mark fields as touched immediately
  onFieldChange(fieldName: string): void {
    const field = this.matchForm.get(fieldName);
    if (field) {
      field.markAsTouched();
      field.updateValueAndValidity();
    }
    
    // Manually trigger form validation
    this.matchForm.updateValueAndValidity();
    
    // Force change detection to update UI
    setTimeout(() => {
      this.matchForm.updateValueAndValidity();
    }, 0);
  }
}
