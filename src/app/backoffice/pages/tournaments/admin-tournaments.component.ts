import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TournamentService } from '../../../shared/services/tournament.service';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { Tournament, TournamentType } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { TournamentFormComponent } from './tournament-form.component';
import { TournamentBracketComponent } from './tournament-bracket.component';
import { TournamentLeagueTableComponent } from './tournament-league-table.component';
import { AlertService } from '../../../shared/services/alert.service';
import { AlertModalComponent } from '../../../shared/components/alert-modal/alert-modal.component';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-admin-tournaments',
  standalone: true,
  imports: [CommonModule, RouterLink, TournamentFormComponent, TournamentBracketComponent, TournamentLeagueTableComponent, AlertModalComponent, ConfirmModalComponent],
  templateUrl: './admin-tournaments.component.html',
  styleUrl: './admin-tournaments.component.css'
})
export class AdminTournamentsComponent implements OnInit {
  tournaments: Tournament[] = [];
  matches: Match[] = [];
  teams: Team[] = [];
  loading = false;
  error: string | null = null;
  showCreateForm = false;
  showSmartGenerator = false;
  editingTournament: Tournament | null = null;
  viewingTournament: Tournament | null = null;
  tournamentType = TournamentType;

  constructor(
    private tournamentService: TournamentService,
    private matchService: MatchService,
    private teamService: TeamService,
    private alertService: AlertService
  ) { }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = null;

    // Load tournaments, matches, and teams in parallel
    Promise.all([
      this.tournamentService.getAll().toPromise(),
      this.matchService.getAll().toPromise(),
      this.teamService.getAll().toPromise()
    ]).then(([tournaments, matches, teams]) => {
      this.tournaments = tournaments || [];
      this.matches = matches || [];
      this.teams = teams || [];
    }).catch(err => {
      this.error = 'Failed to load data';
      console.error('Error loading data:', err);
    }).finally(() => {
      this.loading = false;
    });
  }

  createTournament(): void {
    this.editingTournament = null;
    this.showCreateForm = true;
    this.showSmartGenerator = false;
  }

  openSmartGenerator(): void {
    this.editingTournament = null;
    this.showSmartGenerator = true;
    this.showCreateForm = false;
  }

  editTournament(tournament: Tournament): void {
    this.editingTournament = tournament;
    this.showCreateForm = true;
    this.showSmartGenerator = false;
  }

  closeForms(): void {
    this.showCreateForm = false;
    this.showSmartGenerator = false;
    this.editingTournament = null;
  }

  viewTournamentDetails(tournament: Tournament): void {
    this.viewingTournament = tournament;
  }

  closeTournamentDetails(): void {
    this.viewingTournament = null;
  }

  getTeamName(teamId: number | null | undefined): string {
    if (!teamId) return 'TBD';
    const team = this.teams.find(t => t.id === teamId);
    return team?.name || `Team ${teamId}`;
  }

  async deleteTournament(tournament: Tournament): Promise<void> {
    if (!tournament.id) {
      console.error('Tournament ID is undefined');
      return;
    }

    const confirmed = await this.alertService.confirm('Delete Tournament', 'Are you sure you want to delete this tournament? This action cannot be undone.');
    if (confirmed) {
      this.tournamentService.delete(tournament.id).subscribe({
        next: () => {
          this.tournaments = this.tournaments.filter(t => t.id !== tournament.id);
          this.alertService.showAlert('Deleted', 'Tournament deleted successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Error', 'Failed to delete tournament');
          console.error('Error deleting tournament:', err);
        }
      });
    }
  }

  onSaveTournament(tournament: Tournament): void {
    if (this.editingTournament) {
      // Update existing tournament
      this.tournamentService.update(this.editingTournament.id!, tournament).subscribe({
        next: (updatedTournament) => {
          this.tournaments = this.tournaments.map(t => t.id === updatedTournament.id ? updatedTournament : t);
          this.showCreateForm = false;
          this.editingTournament = null;
          this.alertService.showAlert('Updated', 'Tournament updated successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Update Failed', 'Failed to update tournament');
          console.error('Error updating tournament:', err);
        }
      });
    } else {
      // Create new tournament
      this.tournamentService.create(tournament).subscribe({
        next: (newTournament) => {
          this.tournaments.push(newTournament);
          this.showCreateForm = false;
          this.alertService.showAlert('Success', 'New tournament created successfully', 'success');
        },
        error: (err) => {
          this.alertService.showAlert('Creation Failed', 'Failed to create tournament');
          console.error('Error creating tournament:', err);
        }
      });
    }
  }

  onGenerateTournament(event: { tournament: Tournament, config: any }): void {
    console.log('Generating tournament:', event);

    // First save the tournament, then generate the structure
    if (this.editingTournament) {
      // Update existing and then generate
      this.tournamentService.update(this.editingTournament.id!, event.tournament).subscribe({
        next: (updatedTournament) => {
          this.generateTournamentStructure(updatedTournament.id!, event.config);
        },
        error: (err) => {
          this.alertService.showAlert('Error', 'Failed to update tournament before generation');
          console.error('Error:', err);
        }
      });
    } else {
      // Create new and then generate
      this.tournamentService.create(event.tournament).subscribe({
        next: (newTournament) => {
          this.tournaments.push(newTournament);
          this.generateTournamentStructure(newTournament.id!, event.config);
        },
        error: (err) => {
          this.alertService.showAlert('Error', 'Failed to create tournament before generation');
          console.error('Error:', err);
        }
      });
    }
  }

  private generateTournamentStructure(tournamentId: number, config: any): void {
    // Call the backend endpoint to generate matches
    this.tournamentService.generate(tournamentId, config).subscribe({
      next: (generatedTournament) => {
        // Update the tournament in the list
        this.tournaments = this.tournaments.map(t =>
          t.id === generatedTournament.id ? generatedTournament : t
        );
        this.alertService.showAlert('Generated', `Tournament generated successfully! ${config.type === 'KNOCKOUT' ? 'Knockout bracket' : 'League schedule'} created with ${config.teamIds?.length || 0} teams.`, 'success');
        this.showCreateForm = false;
        this.editingTournament = null;
        this.loadData();
      },
      error: (err) => {
        this.alertService.showAlert('Generation Failed', 'Failed to generate tournament structure');
        console.error('Error generating tournament:', err);
      }
    });
  }

  getTournamentStatusClass(status: string): string {
    switch (status) {
      case 'UPCOMING': return 'bg-blue-500/20 text-blue-300';
      case 'ONGOING': return 'bg-green-500/20 text-green-300';
      case 'COMPLETED': return 'bg-gray-500/20 text-gray-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  getMatchCount(tournament: Tournament): number {
    return tournament.matches ? tournament.matches.length : 0;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}
