import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Tournament, TournamentStatus } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { TeamService } from '../../../shared/services/team.service';

@Component({
  selector: 'app-tournament-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './tournament-form.component.html',
  styleUrls: ['./tournament-form.component.css']
})
export class TournamentFormComponent {
  @Input() tournament: Tournament | null = null;
  @Input() availableMatches: Match[] = [];
  @Input() teams: Team[] = [];
  @Output() save = new EventEmitter<Tournament>();
  @Output() cancel = new EventEmitter<void>();

  tournamentForm: FormGroup;

  constructor(private fb: FormBuilder, private teamService: TeamService) {
    this.tournamentForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      startDate: ['', [Validators.required, this.createDateValidator('startDate')]],
      endDate: ['', [Validators.required, this.createDateValidator('endDate')]],
      status: [TournamentStatus.UPCOMING, Validators.required],
      selectedMatchIds: [[]]
    }, { validators: this.dateRangeValidator() });

    // Set initial values if editing
    if (this.tournament) {
      this.tournamentForm.patchValue({
        name: this.tournament.name,
        startDate: this.formatDateForInput(this.tournament.startDate),
        endDate: this.formatDateForInput(this.tournament.endDate),
        status: this.tournament.status,
        selectedMatchIds: this.tournament.matches?.map(m => m.id) || []
      });
    }
  }

  ngOnChanges(): void {
    if (this.tournament) {
      this.tournamentForm.patchValue({
        name: this.tournament.name,
        startDate: this.formatDateForInput(this.tournament.startDate),
        endDate: this.formatDateForInput(this.tournament.endDate),
        status: this.tournament.status,
        selectedMatchIds: this.tournament.matches?.map(m => m.id) || []
      });
    }
  }

  onSubmit(): void {
    if (this.tournamentForm.invalid) {
      this.tournamentForm.markAllAsTouched();
      return;
    }

    const formValue = this.tournamentForm.value;
    const selectedMatches = this.availableMatches.filter(m => formValue.selectedMatchIds.includes(m.id));

    const tournamentData: any = {
      name: formValue.name,
      startDate: new Date(formValue.startDate).toISOString().split('T')[0],
      endDate: new Date(formValue.endDate).toISOString().split('T')[0],
      status: formValue.status,
      matchIds: formValue.selectedMatchIds // Send only the IDs, not full match objects
    };

    console.log('Sending tournament data:', tournamentData);
    this.save.emit(tournamentData);
  }

  onCancel(): void {
    this.cancel.emit();
  }

  formatDateForInput(dateString: string): string {
    const date = new Date(dateString);
    return date.toISOString().slice(0, 10); // Format: YYYY-MM-DD
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.tournamentForm.get(fieldName);
    return field ? field.invalid && field.touched : false;
  }

  getErrorMessage(fieldName: string): string {
    const field = this.tournamentForm.get(fieldName);
    if (!field) return '';

    if (field.hasError('required')) {
      return 'This field is required';
    }
    if (field.hasError('maxlength')) {
      return 'Maximum 100 characters';
    }
    return '';
  }

  onMatchSelectionChange(matchId: number | undefined, event: Event): void {
    if (!matchId) return;
    
    const checkbox = event.target as HTMLInputElement;
    const currentSelection = this.tournamentForm.get('selectedMatchIds')?.value || [];
    
    if (checkbox.checked) {
      // Add match to selection
      this.tournamentForm.patchValue({
        selectedMatchIds: [...currentSelection, matchId]
      });
    } else {
      // Remove match from selection
      this.tournamentForm.patchValue({
        selectedMatchIds: currentSelection.filter((id: number) => id !== matchId)
      });
    }
  }

  isMatchSelected(matchId: number | undefined): boolean {
    if (!matchId) return false;
    const selectedIds = this.tournamentForm.get('selectedMatchIds')?.value || [];
    return selectedIds.includes(matchId);
  }

  getMatchDisplayText(match: Match): string {
    if (!this.teams || this.teams.length === 0) {
      // Fallback when teams data isn't loaded yet
      return `Match ID: ${match.id} - Loading teams...`;
    }
    
    const homeTeamName = this.getTeamName(match.homeTeamId);
    const awayTeamName = this.getTeamName(match.awayTeamId);
    const date = match.matchDate ? new Date(match.matchDate).toLocaleDateString() : 'No date';
    return `${homeTeamName} vs ${awayTeamName} - ${date}`;
  }

  getTeamName(teamId: number | undefined): string {
    if (!teamId) return 'Unknown Team';
    const team = this.teams.find(t => t.id === teamId);
    return team ? team.name : `Team ${teamId}`;
  }

  // Date validation methods
  createDateValidator(fieldName: string): Validators {
    return (control: AbstractControl): { [key: string]: any } | null => {
      if (!control.value) return null;
      
      const selectedDate = new Date(control.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Set to start of day for comparison
      
      if (selectedDate < today) {
        return { dateInPast: true };
      }
      
      return null;
    };
  }

  dateRangeValidator(): Validators {
    return (group: AbstractControl): { [key: string]: any } | null => {
      const startDate = group.get('startDate')?.value;
      const endDate = group.get('endDate')?.value;
      
      if (!startDate || !endDate) return null;
      
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (start >= end) {
        return { dateRangeInvalid: true };
      }
      
      return null;
    };
  }

  hasDateValidationError(fieldName: string): boolean {
    const field = this.tournamentForm.get(fieldName);
    if (!field) return false;
    
    // Check for individual field errors
    if (field.hasError('dateInPast')) {
      return true;
    }
    
    // Check for date range error on end date field
    if (fieldName === 'endDate' && this.tournamentForm.hasError('dateRangeInvalid')) {
      return true;
    }
    
    return false;
  }

  getDateValidationError(fieldName: string): string {
    const field = this.tournamentForm.get(fieldName);
    
    // Check for individual field errors
    if (field && field.hasError('dateInPast')) {
      return `${fieldName === 'startDate' ? 'Start date' : 'End date'} must be today or a future date`;
    }
    
    // Check for date range error on end date field
    if (fieldName === 'endDate' && this.tournamentForm.hasError('dateRangeInvalid')) {
      return 'End date must be after start date';
    }
    
    return '';
  }
}
