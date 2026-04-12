import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './match-list.component.html',
  styleUrls: ['./match-list.component.css']
})
export class MatchListComponent implements OnInit {
  matches: Match[] = [];
  teams: Team[] = [];
  loading = false;
  error: string | null = null;
  currentUserId: number | null = null;
  
  // Track which team the user joined for each match (matchId -> teamId)
  joinedTeams: Map<number, number> = new Map();
  
  // Filter properties
  searchTerm: string = '';
  selectedStatus: string = '';
  selectedAvailability: string = '';

  constructor(
    private matchService: MatchService, 
    private teamService: TeamService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.getCurrentUserId();
    this.loadMatches();
    this.loadTeams();
    this.loadUserJoinedMatches();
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
    
    console.log('Loading matches...');
    this.matchService.getAll().subscribe({
      next: (matches) => {
        this.matches = matches;
        this.loading = false;
        console.log('Matches loaded successfully:', matches);
        console.log('Number of matches loaded:', matches.length);
        console.log('Matches content:', JSON.stringify(matches, null, 2));
        
        // Debug team IDs in matches
        matches.forEach((match, index) => {
          console.log(`Match ${index + 1} (ID: ${match.id}):`);
          console.log(`  Home Team ID: ${match.homeTeamId}`);
          console.log(`  Away Team ID: ${match.awayTeamId}`);
          console.log(`  Resolved Home Team Name: ${this.getTeamName(match.homeTeamId)}`);
          console.log(`  Resolved Away Team Name: ${this.getTeamName(match.awayTeamId)}`);
        });
      },
      error: (err) => {
        this.error = 'Failed to load matches. Please try again later.';
        this.loading = false;
        console.error('Error loading matches:', err);
        console.error('Matches loading error details:', err.message, err.status, err.url);
      }
    });
  }

  loadTeams(): void {
    console.log('Loading teams...');
    this.teamService.getAll().subscribe({
      next: (teams) => {
        this.teams = teams;
        console.log('Teams loaded successfully:', teams);
        console.log('Number of teams loaded:', teams.length);
        console.log('Teams array content:', JSON.stringify(teams, null, 2));
      },
      error: (err) => {
        console.error('Error loading teams:', err);
        console.error('Teams loading error details:', err.message, err.status, err.url);
      }
    });
  }

  loadUserJoinedMatches(): void {
    if (!this.currentUserId) {
      console.log('No current user, skipping loadUserJoinedMatches');
      return;
    }

    console.log(`Loading joined matches for user ${this.currentUserId}...`);
    this.matchService.getUserJoinedMatches(this.currentUserId).subscribe({
      next: (joinedMatches) => {
        console.log('User joined matches loaded:', joinedMatches);
        
        // Populate the joinedTeams Map
        this.joinedTeams.clear();
        joinedMatches.forEach(item => {
          this.joinedTeams.set(item.matchId, item.teamId);
        });
        
        console.log('joinedTeams Map populated:', this.joinedTeams);
        console.log('Participated matches count:', this.getUserParticipatedMatches().length);
      },
      error: (err) => {
        console.error('Error loading user joined matches:', err);
      }
    });
  }

  // Search and Filter Methods
  onSearch(): void {
    console.log('Searching for team:', this.searchTerm);
    if (this.searchTerm.trim()) {
      this.matchService.searchByTeamName(this.searchTerm).subscribe({
        next: (matches) => {
          this.matches = matches;
          console.log('Search results:', matches);
        },
        error: (err) => {
          console.error('Search error:', err);
          this.error = 'Failed to search matches';
        }
      });
    } else {
      // If search is cleared, reload all matches
      this.loadMatches();
    }
  }

  onFilterChange(): void {
    console.log('Filter changed:', {
      status: this.selectedStatus,
      availability: this.selectedAvailability
    });
    
    const filters: any = {};
    
    if (this.selectedStatus) {
      filters.status = this.selectedStatus;
    }
    
    if (this.selectedAvailability === 'available' || this.selectedAvailability === 'full') {
      filters.availability = this.selectedAvailability;
    }
    
    // Only call API if we have filters, otherwise load all
    if (Object.keys(filters).length > 0 || this.searchTerm) {
      // If search term exists, add it to filters
      if (this.searchTerm) {
        filters.teamSearch = this.searchTerm;
      }
      
      this.matchService.getMatchesWithFilters(filters).subscribe({
        next: (matches) => {
          this.matches = matches;
          console.log('Filtered matches:', matches);
        },
        error: (err) => {
          console.error('Filter error:', err);
          this.error = 'Failed to filter matches';
        }
      });
    } else {
      this.loadMatches();
    }
  }

  clearFilters(): void {
    console.log('Clearing all filters');
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedAvailability = '';
    this.loadMatches();
  }

  getTeamName(teamId: number): string {
    console.log(`getTeamName called with teamId: ${teamId}`);
    console.log(`Current teams array length: ${this.teams.length}`);
    console.log(`Current teams array:`, this.teams);
    
    const team = this.teams.find(t => {
      console.log(`  Checking team: id=${t.id}, name=${t.name}, type=${typeof t.id}`);
      return t.id === teamId;
    });
    
    console.log(`Team found for ID ${teamId}:`, team);
    
    if (team) {
      console.log(`Returning team name: ${team.name}`);
      return team.name;
    } else {
      console.log(`Team not found, returning default: Team ${teamId}`);
      return `Team ${teamId}`;
    }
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

  // Helper methods for spot management
  getHomeTeamSpotsAvailable(match: Match): number {
    const maxPlayers = match.maxPlayersPerTeam || 11;
    const participants = match.homeTeamParticipants || 0;
    return maxPlayers - participants;
  }

  getAwayTeamSpotsAvailable(match: Match): number {
    const maxPlayers = match.maxPlayersPerTeam || 11;
    const participants = match.awayTeamParticipants || 0;
    return maxPlayers - participants;
  }

  isHomeTeamFull(match: Match): boolean {
    return this.getHomeTeamSpotsAvailable(match) <= 0;
  }

  isAwayTeamFull(match: Match): boolean {
    return this.getAwayTeamSpotsAvailable(match) <= 0;
  }

  areBothTeamsFull(match: Match): boolean {
    return this.isHomeTeamFull(match) && this.isAwayTeamFull(match);
  }

  canJoinMatch(match: Match): boolean {
    return match.status === 'SCHEDULED' && !this.hasUserParticipated(match.id!) && !this.areBothTeamsFull(match);
  }

  canJoinHomeTeam(match: Match): boolean {
    return match.status === 'SCHEDULED' && !this.hasUserParticipated(match.id!) && !this.isHomeTeamFull(match);
  }

  canJoinAwayTeam(match: Match): boolean {
    return match.status === 'SCHEDULED' && !this.hasUserParticipated(match.id!) && !this.isAwayTeamFull(match);
  }

  hasUserParticipated(matchId: number): boolean {
    // Check if this match is in our joined teams tracking
    const hasJoined = this.joinedTeams.has(matchId);
    console.log(`hasUserParticipated check for match ${matchId}:`, hasJoined, 'joinedTeams:', this.joinedTeams);
    return hasJoined;
  }

  joinMatch(match: Match, teamId: number): void {
    if (!this.authService.isAuthenticated) {
      alert('Please login to participate in matches');
      return;
    }

    this.matchService.joinMatch(match.id!, teamId).subscribe({
      next: (updatedMatch) => {
        // Update the match in the local array with the response from backend
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
        }
        
        // Track which team the user joined
        this.joinedTeams.set(match.id!, teamId);
        console.log(`User joined match ${match.id} on team ${teamId}. joinedTeams:`, this.joinedTeams);
        
        const teamName = this.getTeamName(teamId);
        alert(`You have successfully joined ${teamName} in the match: ${this.getTeamName(match.homeTeamId)} vs ${this.getTeamName(match.awayTeamId)}`);
      },
      error: (err) => {
        alert('Failed to join match. ' + (err.error?.message || 'Please try again.'));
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
        
        // Remove from joined teams tracking
        this.joinedTeams.delete(match.id!);
        console.log(`User left match ${match.id}. joinedTeams:`, this.joinedTeams);
        
        alert(`You have left the match: ${this.getTeamName(match.homeTeamId)} vs ${this.getTeamName(match.awayTeamId)}`);
      },
      error: (err) => {
        alert('Failed to leave match. Please try again.');
        console.error('Error leaving match:', err);
      }
    });
  }

  // Get the name of the team the user joined for a specific match
  getJoinedTeamName(matchId: number): string {
    const teamId = this.joinedTeams.get(matchId);
    if (teamId) {
      return this.getTeamName(teamId);
    }
    return '';
  }

  // Get participated matches with team info
  getUserParticipatedMatches(): Match[] {
    return this.matches.filter(match => this.hasUserParticipated(match.id!));
  }

  getTournamentName(match: Match): string {
    if (match.tournament && match.tournament.name) {
      return match.tournament.name;
    }
    return 'Friendly';
  }
}
