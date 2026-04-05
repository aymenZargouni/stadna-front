import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TournamentService } from '../../../shared/services/tournament.service';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { Tournament } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { TournamentFormComponent } from './tournament-form.component';

@Component({
  selector: 'app-admin-tournaments',
  standalone: true,
  imports: [CommonModule, RouterLink, TournamentFormComponent],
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
  editingTournament: Tournament | null = null;

  constructor(
    private tournamentService: TournamentService,
    private matchService: MatchService,
    private teamService: TeamService
  ) {}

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
  }

  editTournament(tournament: Tournament): void {
    this.editingTournament = tournament;
    this.showCreateForm = true;
  }

  deleteTournament(tournament: Tournament): void {
    if (!tournament.id) {
      console.error('Tournament ID is undefined');
      return;
    }
    
    if (confirm('Are you sure you want to delete this tournament?')) {
      this.tournamentService.delete(tournament.id).subscribe({
        next: () => {
          this.tournaments = this.tournaments.filter(t => t.id !== tournament.id);
        },
        error: (err) => {
          alert('Failed to delete tournament');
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
        },
        error: (err) => {
          alert('Failed to update tournament');
          console.error('Error updating tournament:', err);
        }
      });
    } else {
      // Create new tournament
      this.tournamentService.create(tournament).subscribe({
        next: (newTournament) => {
          this.tournaments.push(newTournament);
          this.showCreateForm = false;
        },
        error: (err) => {
          alert('Failed to create tournament');
          console.error('Error creating tournament:', err);
        }
      });
    }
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
