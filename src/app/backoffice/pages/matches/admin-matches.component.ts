import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { TournamentService } from '../../../shared/services/tournament.service';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { Tournament } from '../../../shared/models/tournament.model';
import { MatchFormComponent } from './match-form.component';
import { AlertService } from '../../../shared/services/alert.service';
import { AlertModalComponent } from '../../../shared/components/alert-modal/alert-modal.component';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-admin-matches',
  standalone: true,
  imports: [CommonModule, RouterLink, MatchFormComponent, AlertModalComponent, ConfirmModalComponent],
  templateUrl: './admin-matches.component.html',
  styleUrl: './admin-matches.component.css'
})
export class AdminMatchesComponent implements OnInit {
  matches: Match[] = [];
  teams: Team[] = [];
  tournaments: Tournament[] = [];
  loading = false;
  error: string | null = null;
  showCreateForm = false;
  editingMatch: Match | null = null;

  constructor(
    private matchService: MatchService,
    private teamService: TeamService,
    private tournamentService: TournamentService,
    private alertService: AlertService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = null;
    
    // Load all data in parallel
    this.matchService.getAll().subscribe({
      next: (matches) => {
        this.matches = matches;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load matches';
        this.loading = false;
      }
    });

    this.teamService.getAll().subscribe({
      next: (teams) => {
        this.teams = teams;
      },
      error: (err) => {
        console.error('Error loading teams:', err);
      }
    });

    this.tournamentService.getAll().subscribe({
      next: (tournaments) => {
        this.tournaments = tournaments;
      },
      error: (err) => {
        console.error('Error loading tournaments:', err);
      }
    });
  }

  getTeamName(teamId: number): string {
    const team = this.teams.find(t => t.id === teamId);
    return team ? team.name : `Team ${teamId}`;
  }

  getTournamentName(match: Match): string {
    // First check if match has a tournament object
    if (match.tournament && match.tournament.name) {
      return match.tournament.name;
    }
    
    // Check if match is part of any tournament by looking through tournament matches
    for (const tournament of this.tournaments) {
      if (tournament.matches && tournament.matches.some(m => m.id === match.id)) {
        return tournament.name;
      }
    }
    
    // Default to Friendly if no tournament found
    return 'Friendly';
  }

  async deleteMatch(id: number): Promise<void> {
    const confirmed = await this.alertService.confirm('Delete Match', 'Are you sure you want to delete this match? This action cannot be undone.');
    if (confirmed) {
      this.matchService.delete(id).subscribe({
        next: () => {
          this.matches = this.matches.filter(m => m.id !== id);
          this.alertService.showAlert('Deleted', 'Match deleted successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Error', 'Failed to delete match');
          console.error('Error deleting match:', err);
        }
      });
    }
  }

  editMatch(match: Match): void {
    this.editingMatch = { ...match };
    this.showCreateForm = true;
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'No date';
    return new Date(dateString).toLocaleDateString();
  }

  formatTime(dateString: string | undefined): string {
    if (!dateString) return '--:--';
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'SCHEDULED': return 'bg-blue-500/20 text-blue-300';
      case 'PLAYED': return 'bg-green-500/20 text-green-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  onSaveMatch(match: Match): void {
    // Explicitly set the type as TOURNAMENT for administrative match creation
    match.type = 'TOURNAMENT';
    
    if (this.editingMatch) {
      // Update existing match
      this.matchService.update(this.editingMatch.id!, match).subscribe({
        next: (updatedMatch) => {
          this.matches = this.matches.map(m => m.id === updatedMatch.id ? updatedMatch : m);
          this.showCreateForm = false;
          this.editingMatch = null;
          this.alertService.showAlert('Updated', 'Match details updated successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Update Failed', 'Failed to update match');
          console.error('Error updating match:', err);
        }
      });
    } else {
      // Create new match
      const creation$ = match.tournamentId 
        ? this.matchService.createForTournament(match.tournamentId, match)
        : this.matchService.create(match);

      creation$.subscribe({
        next: (newMatch) => {
          this.matches.push(newMatch);
          this.showCreateForm = false;
          this.alertService.showAlert('Success', 'New match created successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Creation Failed', 'Failed to create match. Check if all required fields are filled.');
          console.error('Error creating match:', err);
        }
      });
    }
  }
}
