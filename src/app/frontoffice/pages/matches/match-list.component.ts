import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Match, MatchType, SkillLevel } from '../../../shared/models/match.model';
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
  
  // Tab management
  activeTab: 'official' | 'casual' = 'official';
  
  // Casual match form
  showCreateCasualMatch = false;
  casualMatchForm = {
    matchDate: '',
    skillLevel: SkillLevel.ANY,
    isPrivate: false,
    matchCode: '',
    description: '',
    teamName: ''
  };

  // Join casual match form
  showJoinCasualMatch = false;
  joinCasualMatchForm = {
    matchId: 0,
    side: 'home' as 'home' | 'away',
    matchCode: '',
    teamOption: 'create' as 'create' | 'join',
    teamName: '',
    existingTeamId: 0
  };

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

  switchTab(tab: 'official' | 'casual'): void {
    this.activeTab = tab;
    if (tab === 'casual') {
      this.loadCasualMatches();
    } else {
      this.loadMatches();
    }
  }

  loadCasualMatches(): void {
    this.loading = true;
    this.error = null;
    
    this.matchService.getCasualMatches().subscribe({
      next: (matches) => {
        this.matches = matches;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load casual matches';
        this.loading = false;
        console.error('Error loading casual matches:', err);
      }
    });
  }

  openCreateCasualMatch(): void {
    if (!this.authService.isAuthenticated) {
      alert('Please login to create a casual match');
      return;
    }
    this.showCreateCasualMatch = true;
  }

  closeCreateCasualMatch(): void {
    this.showCreateCasualMatch = false;
    this.casualMatchForm = {
      matchDate: '',
      skillLevel: SkillLevel.ANY,
      isPrivate: false,
      matchCode: '',
      description: '',
      teamName: ''
    };
  }

  submitCreateCasualMatch(): void {
    if (!this.casualMatchForm.matchDate) {
      alert('Please select a match date and time');
      return;
    }

    if (!this.casualMatchForm.teamName) {
      alert('Please enter a team name');
      return;
    }

    if (this.casualMatchForm.isPrivate && !this.casualMatchForm.matchCode) {
      alert('Please enter a match code for this private match');
      return;
    }

    if (!this.currentUserId) {
      alert('You must be logged in to create a match');
      return;
    }

    const matchData = {
      ...this.casualMatchForm,
      creatorUserId: this.currentUserId!
    };

    this.matchService.createCasualMatch(matchData).subscribe({
      next: (createdMatch) => {
        this.matches.unshift(createdMatch);
        this.closeCreateCasualMatch();
        this.loadTeams(); // Reload teams to include the newly created team
        alert('Casual match created successfully! You have automatically joined the home team.');
      },
      error: (err) => {
        alert('Failed to create casual match');
        console.error('Error creating casual match:', err);
      }
    });
  }

  openJoinCasualMatch(match: Match, side: 'home' | 'away'): void {
    if (!this.authService.isAuthenticated) {
      alert('Please log in to join a match');
      return;
    }

    this.joinCasualMatchForm.matchId = match.id!;
    this.joinCasualMatchForm.side = side;
    this.joinCasualMatchForm.matchCode = '';
    
    // Check if the side being joined already has a team
    const existingTeamId = side === 'home' ? match.homeTeamId : match.awayTeamId;
    const hasTeam = existingTeamId !== null && existingTeamId > (side === 'home' ? 1 : 2);
    
    if (hasTeam) {
      this.joinCasualMatchForm.teamOption = 'join';
    } else {
      this.joinCasualMatchForm.teamOption = 'create';
    }
    
    this.joinCasualMatchForm.teamName = '';
    this.joinCasualMatchForm.existingTeamId = 0;

    this.showJoinCasualMatch = true;
  }

  closeJoinCasualMatch(): void {
    this.showJoinCasualMatch = false;
    this.joinCasualMatchForm = {
      matchId: 0,
      side: 'home',
      matchCode: '',
      teamOption: 'create',
      teamName: '',
      existingTeamId: 0
    };
  }

  submitJoinCasualMatch(): void {
    if (this.joinCasualMatchForm.matchCode === '' && this.isCurrentMatchPrivate) {
      alert('Please enter the match code for this private match');
      return;
    }

    // Skip team name validation if side already has an existing team
    if (!this.sideHasExistingTeam && this.joinCasualMatchForm.teamOption === 'create' && !this.joinCasualMatchForm.teamName) {
      alert('Please enter a team name');
      return;
    }

    const teamName = this.joinCasualMatchForm.teamOption === 'create' ? this.joinCasualMatchForm.teamName : undefined;

    console.log('Joining casual match with teamName:', teamName);
    console.log('Joining side:', this.joinCasualMatchForm.side);
    console.log('Side has existing team:', this.sideHasExistingTeam);

    this.matchService.joinCasualMatch(
      this.joinCasualMatchForm.matchId,
      this.joinCasualMatchForm.side,
      this.joinCasualMatchForm.matchCode || undefined,
      this.sideHasExistingTeam ? undefined : teamName
    ).subscribe({
      next: (updatedMatch) => {
        console.log('Updated match received:', updatedMatch);
        console.log('Home team ID:', updatedMatch.homeTeamId);
        console.log('Away team ID:', updatedMatch.awayTeamId);
        
        const index = this.matches.findIndex(m => m.id === this.joinCasualMatchForm.matchId);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
        }
        this.joinedTeams.set(this.joinCasualMatchForm.matchId, this.joinCasualMatchForm.side === 'home' ? 1 : 2);
        
        // Reload teams to include newly created teams
        if (teamName && !this.sideHasExistingTeam) {
          console.log('Reloading teams after creating team:', teamName);
          this.loadTeams();
        }
        
        this.closeJoinCasualMatch();
        alert(`You joined the ${this.joinCasualMatchForm.side} team!`);
      },
      error: (err) => {
        const errorMessage = err.error?.message || err.message || 'Failed to join match. Please try again.';
        alert(errorMessage);
        console.error('Error joining casual match:', err);
      }
    });
  }

  joinCasualMatch(match: Match, side: 'home' | 'away'): void {
    this.openJoinCasualMatch(match, side);
  }

  get currentJoinMatch(): Match | null {
    return this.matches.find(m => m.id === this.joinCasualMatchForm.matchId) || null;
  }

  get isCurrentMatchPrivate(): boolean {
    return this.currentJoinMatch?.isPrivate || false;
  }

  get hasExistingTeams(): boolean {
    return (this.currentJoinMatch?.homeTeamId !== null && this.currentJoinMatch?.homeTeamId !== 1) ||
           (this.currentJoinMatch?.awayTeamId !== null && this.currentJoinMatch?.awayTeamId !== 2);
  }

  get sideHasExistingTeam(): boolean {
    if (!this.currentJoinMatch) return false;
    
    if (this.joinCasualMatchForm.side === 'home') {
      const homeTeamId = this.currentJoinMatch.homeTeamId;
      return homeTeamId !== null && homeTeamId > 1;
    } else {
      const awayTeamId = this.currentJoinMatch.awayTeamId;
      return awayTeamId !== null && awayTeamId > 2;
    }
  }

  get homeTeamName(): string {
    if (this.currentJoinMatch?.homeTeamId && this.currentJoinMatch.homeTeamId !== 1) {
      return this.getTeamName(this.currentJoinMatch.homeTeamId);
    }
    return '';
  }

  get awayTeamName(): string {
    if (this.currentJoinMatch?.awayTeamId && this.currentJoinMatch.awayTeamId !== 2) {
      return this.getTeamName(this.currentJoinMatch.awayTeamId);
    }
    return '';
  }

  get homeTeamIdValue(): number {
    return this.currentJoinMatch?.homeTeamId && this.currentJoinMatch.homeTeamId !== 1 
      ? this.currentJoinMatch.homeTeamId 
      : 0;
  }

  get awayTeamIdValue(): number {
    return this.currentJoinMatch?.awayTeamId && this.currentJoinMatch.awayTeamId !== 2 
      ? this.currentJoinMatch.awayTeamId 
      : 0;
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
        // Filter for official matches only
        this.matches = matches.filter(m => m.matchType !== 'CASUAL');
        this.loading = false;
        console.log('Matches loaded successfully:', this.matches);
        console.log('Number of matches loaded:', this.matches.length);
        console.log('Matches content:', JSON.stringify(this.matches, null, 2));
        
        // Debug team IDs in matches
        this.matches.forEach((match, index) => {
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
        
        // Log team IDs for debugging
        teams.forEach(team => {
          console.log(`Team ID: ${team.id}, Name: ${team.name}`);
        });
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

  getTeamNameForMatch(match: Match, isHome: boolean): string {
    // For casual matches, use simplified naming or created team names
    if (match.matchType === 'CASUAL') {
      const teamId = isHome ? match.homeTeamId : match.awayTeamId;
      if (teamId === 1) return 'Home Team';
      if (teamId === 2) return 'Away Team';
      if (teamId && teamId > 2) {
        // A team was created for this casual match
        const team = this.teams.find(t => t.id === teamId);
        return team ? team.name : isHome ? 'Home Team' : 'Away Team';
      }
      return isHome ? 'Home Team' : 'Away Team';
    }
    
    // For official matches, use the actual team names
    const teamId = isHome ? match.homeTeamId : match.awayTeamId;
    return this.getTeamName(teamId);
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
      const match = this.matches.find(m => m.id === matchId);
      if (match) {
        const isHome = teamId === match.homeTeamId;
        return this.getTeamNameForMatch(match, isHome);
      }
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
