import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './match-list.component.html',
  styleUrls: ['./match-list.component.css']
})
export class MatchListComponent implements OnInit {
  matches: Match[] = [];
  teams: Team[] = [];
  loading = false;
  error: string | null = null;
  currentUserId: number | null = null;

  constructor(
    private matchService: MatchService, 
    private teamService: TeamService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.getCurrentUserId();
    this.loadMatches();
    this.loadTeams();
  }

  getCurrentUserId(): void {
    // Get current user from auth service
    const currentUser = this.authService.session;
    console.log('MatchList - AuthService session:', currentUser);
    console.log('MatchList - AuthService session userId:', currentUser?.userId);
    console.log('MatchList - Is authenticated:', this.authService.isAuthenticated);
    
    if (currentUser && this.authService.isAuthenticated) {
      this.currentUserId = currentUser.userId;
      console.log('MatchList - Set currentUserId to:', this.currentUserId);
    } else {
      console.log('MatchList - No authenticated user found');
      this.currentUserId = null;
    }
  }

  loadMatches(): void {
    this.loading = true;
    this.error = null;
    
    this.matchService.getAll().subscribe({
      next: (matches) => {
        this.matches = matches;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load matches. Please try again later.';
        this.loading = false;
        console.error('Error loading matches:', err);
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
      case 'SCHEDULED': return 'bg-blue-500/20 text-blue-300';
      case 'PLAYED': return 'bg-green-500/20 text-green-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  canJoinMatch(match: Match): boolean {
    return match.status === 'SCHEDULED' && !this.hasUserParticipated(match.id!) && !match.user;
  }

  hasUserParticipated(matchId: number): boolean {
    return this.matches.some(match => match.id === matchId && match.user?.id === this.currentUserId);
  }

  joinMatch(match: Match): void {
    if (!this.authService.isAuthenticated) {
      alert('Please login to participate in matches');
      return;
    }

    this.matchService.joinMatch(match.id!).subscribe({
      next: (updatedMatch) => {
        // Update the match in the local array with the response from backend
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
        }
        alert(`You have successfully joined the match: ${this.getTeamName(match.homeTeamId)} vs ${this.getTeamName(match.awayTeamId)}`);
      },
      error: (err) => {
        alert('Failed to join match. Please try again.');
        console.error('Error joining match:', err);
      }
    });
  }

  leaveMatch(match: Match): void {
    this.matchService.leaveMatch(match.id!).subscribe({
      next: (updatedMatch) => {
        // Update the match in the local array with the response from backend
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
        }
        alert(`You have left the match: ${this.getTeamName(match.homeTeamId)} vs ${this.getTeamName(match.awayTeamId)}`);
      },
      error: (err) => {
        alert('Failed to leave match. Please try again.');
        console.error('Error leaving match:', err);
      }
    });
  }

  getUserParticipatedMatches(): Match[] {
    return this.matches.filter(match => match.user?.id === this.currentUserId);
  }

  getTournamentName(match: Match): string {
    if (match.tournament && match.tournament.name) {
      return match.tournament.name;
    }
    return 'Friendly';
  }
}
