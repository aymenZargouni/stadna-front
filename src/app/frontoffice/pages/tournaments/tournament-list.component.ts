import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TournamentService } from '../../../shared/services/tournament.service';
import { TeamService } from '../../../shared/services/team.service';
import { Tournament } from '../../../shared/models/tournament.model';
import { Team } from '../../../shared/models/team.model';

@Component({
  selector: 'app-tournament-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tournament-list.component.html',
  styleUrls: ['./tournament-list.component.css']
})
export class TournamentListComponent implements OnInit {
  tournaments: Tournament[] = [];
  teams: Team[] = [];
  loading = false;
  error: string | null = null;

  constructor(private tournamentService: TournamentService, private teamService: TeamService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = null;
    
    // Load tournaments and teams in parallel
    this.tournamentService.getAll().subscribe({
      next: (tournaments) => {
        this.tournaments = tournaments;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load tournaments. Please try again later.';
        this.loading = false;
        console.error('Error loading tournaments:', err);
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

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  getMatchCount(tournament: Tournament): number {
    return tournament.matches ? tournament.matches.length : 0;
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

  formatMatchDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatMatchTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getTeamName(teamId: number): string {
    const team = this.teams.find(t => t.id === teamId);
    return team ? team.name : `Team ${teamId}`;
  }
}
