import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TournamentService } from '../../../shared/services/tournament.service';
import { TeamService } from '../../../shared/services/team.service';
import { Tournament } from '../../../shared/models/tournament.model';
import { Team } from '../../../shared/models/team.model';
import { Match } from '../../../shared/models/match.model';

@Component({
  selector: 'app-tournament-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tournament-detail.component.html',
  styleUrls: ['./tournament-detail.component.css']
})
export class TournamentDetailComponent implements OnInit {
  tournament: Tournament | null = null;
  teams: Team[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private tournamentService: TournamentService,
    private teamService: TeamService
  ) {}

  ngOnInit(): void {
    const tournamentId = this.route.snapshot.paramMap.get('id');
    if (tournamentId) {
      this.loadTournament(Number(tournamentId));
    } else {
      this.error = 'Tournament ID not provided';
    }
  }

  loadTournament(id: number): void {
    this.loading = true;
    this.error = null;
    
    this.tournamentService.getById(id).subscribe({
      next: (tournament) => {
        this.tournament = tournament;
        this.loading = false;
        this.loadTeams();
      },
      error: (err) => {
        this.error = 'Failed to load tournament details. Please try again later.';
        this.loading = false;
        console.error('Error loading tournament:', err);
      }
    });
  }

  loadTeams(): void {
    this.teamService.getAll().subscribe({
      next: (teams) => {
        this.teams = teams;
      },
      error: (err) => {
        console.error('Error loading teams:', err);
      }
    });
  }

  getTeamName(teamId: number): string {
    const team = this.teams.find(t => t.id === teamId);
    return team ? team.name : `Team ${teamId}`;
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'UPCOMING': return 'bg-blue-500/20 text-blue-300';
      case 'ONGOING': return 'bg-green-500/20 text-green-300';
      case 'COMPLETED': return 'bg-gray-500/20 text-gray-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  getMatchStatusColor(status: string): string {
    switch (status) {
      case 'SCHEDULED': return 'bg-blue-500/20 text-blue-300';
      case 'PLAYED': return 'bg-green-500/20 text-green-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatMatchDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatMatchTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getTournamentStatusText(status: string): string {
    switch (status) {
      case 'UPCOMING': return 'Starting Soon';
      case 'ONGOING': return 'In Progress';
      case 'COMPLETED': return 'Finished';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  }

  getMatchCount(): number {
    return this.tournament?.matches ? this.tournament.matches.length : 0;
  }

  goBack(): void {
    this.router.navigate(['/front/tournaments']);
  }
}
