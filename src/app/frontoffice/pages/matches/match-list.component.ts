import { Component, OnInit, AfterViewInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { AuthService } from '../../../auth/services/auth.service';
import { Match, MatchType, SkillLevel } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { ChatModule } from '../../../shared/components/chat/chat.module';
import { ChatComponent } from '../../../shared/components/chat/chat.component';
import * as L from 'leaflet';
import { StadiumService } from '../../../shared/services/stadium.service';
import { Stadium } from '../../../shared/models/stadium.model';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ChatModule],
  templateUrl: './match-list.component.html',
  styleUrls: ['./match-list.component.css']
})
export class MatchListComponent implements OnInit, AfterViewInit {
  matches: Match[] = [];
  teams: Team[] = [];
  loading = true;
  error: string | null = null;
  currentUserId: number | null = null;
  
  // Leaflet Map Logic
  map: L.Map | undefined;
  markerGroup: L.LayerGroup | undefined;
  stadiums: Stadium[] = [];
  
  @ViewChild(ChatComponent) chatComponent!: ChatComponent;
  
  // Track which team the user joined for each match (matchId -> teamId)
  joinedTeams: { [key: number]: number } = {}; 
  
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
    teamName: '',
    latitude: 0,
    longitude: 0,
    address: '',
    maxDistanceKm: 50
  };

  // User Preference Onboarding
  showPreferenceModal = false;
  preferenceForm: any = {
    skillLevel: SkillLevel.BEGINNER,
    preferredPosition: 'CM',
    maxDistanceKm: 25,
    latitude: 36.8065, // Default to Tunis
    longitude: 10.1815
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
    public matchService: MatchService, 
    private teamService: TeamService,
    private stadiumService: StadiumService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.getCurrentUserId();
    this.loadMatches();
    this.loadTeams();
    this.loadUserJoinedMatches();
  }

  ngAfterViewInit(): void {
    if (this.activeTab === 'casual') {
      setTimeout(() => {
        this.initMap();
        this.loadStadiumsForMap();
      }, 500);
    }
  }

  switchTab(tab: 'official' | 'casual'): void {
    this.activeTab = tab;
    if (tab === 'casual') {
      this.checkUserProfile();
      this.loadCasualMatches();
      setTimeout(() => {
        if (!this.map) {
          this.initMap();
        }
        this.loadStadiumsForMap();
      }, 500);
    } else {
      this.loadMatches();
    }
  }

  // Leaflet Geography Implementation
  initMap(): void {
    const mapElement = document.getElementById('casualMap');
    if (mapElement && !this.map) {
      this.map = L.map('casualMap').setView([36.8065, 10.1815], 11); // Default to Tunis

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
      }).addTo(this.map);
    }
  }

  loadStadiumsForMap(): void {
    this.stadiumService.getAllStadiums().subscribe({
      next: (stadiums) => {
        this.stadiums = stadiums;
        if (this.map) {
          this.plotStadiumsOnMap();
        }
      },
      error: (err) => console.error("Failed to load map stadiums", err)
    });
  }

  plotStadiumsOnMap(): void {
    if (!this.map) return;

    if (this.markerGroup) {
      this.markerGroup.clearLayers();
    } else {
      this.markerGroup = L.layerGroup().addTo(this.map);
    }

    this.stadiums.forEach(stadium => {
      if (stadium.latitude && stadium.longitude) {
        
        // Epsilon mathematical tolerance to handle Java Double to JS Number conversion variances
        const activeMatch = this.matches.find(m => {
          if (m.status === 'SCHEDULED') {
            console.log(`Checking match ${m.id} against stadium ${stadium.name}`);
            console.log(`Match coords: [${m.latitude}, ${m.longitude}] | Stadium coords: [${stadium.latitude}, ${stadium.longitude}]`);
          }
          return m.status === 'SCHEDULED' && 
                 m.latitude !== undefined && m.longitude !== undefined &&
                 Math.abs(m.latitude - stadium.latitude!) < 0.0001 && 
                 Math.abs(m.longitude - stadium.longitude!) < 0.0001;
        });

        const hasActiveMatch = !!activeMatch;
        const color = hasActiveMatch ? '#22c55e' : '#3b82f6'; // Green-500 or Blue-500

        const markerIcon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="background-color: ${color}; width: 22px; height: 22px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.5);"></div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        });

        const marker = L.marker([stadium.latitude, stadium.longitude], { icon: markerIcon }).addTo(this.markerGroup!);
        
        if (hasActiveMatch) {
          marker.bindPopup(`
            <div class="text-center p-2">
              <h3 class="font-bold text-lg text-slate-800">${stadium.name}</h3>
              <p class="text-xs font-bold text-green-600 mb-2">⚽ Active Match is Live Here!</p>
              <button id="stadium-btn-${stadium.id}" class="mt-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-1 px-4 rounded w-full">
                Join Match
              </button>
            </div>
          `);

          marker.on('popupopen', () => {
            const btn = document.getElementById(`stadium-btn-${stadium.id}`);
            if (btn) {
              btn.addEventListener('click', () => {
                // If they click map join, assume they want to play Against the creator (away side)
                this.openJoinCasualMatch(activeMatch, 'away');
              });
            }
          });
        } else {
          marker.bindPopup(`
            <div class="text-center p-2">
              <h3 class="font-bold text-lg text-slate-800">${stadium.name}</h3>
              <p class="text-xs text-slate-500 mb-2">${stadium.location}</p>
              <p class="text-sm font-semibold text-blue-600">${stadium.pricePerHour} TND / hr</p>
              <button id="stadium-btn-${stadium.id}" class="mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-1 px-4 rounded w-full">
                Create Match Here
              </button>
            </div>
          `);

          marker.on('popupopen', () => {
            const btn = document.getElementById(`stadium-btn-${stadium.id}`);
            if (btn) {
              btn.addEventListener('click', () => {
                this.openCreateCasualMatchPreFilled(stadium);
              });
            }
          });
        }
      }
    });
  }

  openCreateCasualMatchPreFilled(stadium: Stadium): void {
    if (!this.authService.isAuthenticated) {
      alert('Please login to create a casual match');
      return;
    }
    
    // Auto-fill coordinates from the Clicked Stadium Pin!
    this.showCreateCasualMatch = true;
    this.casualMatchForm.address = stadium.name + ', ' + stadium.location;
    this.casualMatchForm.latitude = stadium.latitude;
    this.casualMatchForm.longitude = stadium.longitude;
    this.cdr.detectChanges();
  }

  checkUserProfile(): void {
    if (!this.currentUserId || !this.authService.isAuthenticated) return;
    
    this.matchService.getUserProfile(this.currentUserId).subscribe({
      next: (profile) => {
        console.log('User profile found:', profile);
        // If profile exists, don't show modal
      },
      error: (err) => {
        // If profile not found (404), show onboarding modal
        if (err.status === 404) {
          this.showPreferenceModal = true;
          this.tryGetGeolocation();
        }
      }
    });
  }

  tryGetGeolocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        this.preferenceForm.latitude = position.coords.latitude;
        this.preferenceForm.longitude = position.coords.longitude;
        console.log('Location captured:', this.preferenceForm.latitude, this.preferenceForm.longitude);
      });
    }
  }

  savePreferences(): void {
    if (!this.currentUserId) return;

    const profileData = {
      userId: this.currentUserId,
      ...this.preferenceForm
    };

    this.matchService.saveUserProfile(profileData).subscribe({
      next: (savedProfile) => {
        console.log('Profile saved to DB:', savedProfile);
        this.showPreferenceModal = false;
        alert('Preferences saved! Your matches are now personalized based on your location and skill.');
        this.loadCasualMatches(); // Reload to apply ranking
      },
      error: (err) => {
        console.error('Error saving profile:', err);
        alert('Failed to save preferences. Please try again.');
      }
    });
  }

  loadCasualMatches(): void {
    this.loading = true;
    this.error = null;
    
    // If user is logged in, use the AI recommendation service
    const fetch$ = this.currentUserId 
      ? this.matchService.getRecommendedMatches(this.currentUserId)
      : this.matchService.getCasualMatches();

    fetch$.subscribe({
      next: (matches) => {
        this.matches = matches;
        // We need to notify our reactive streams that matches have changed
        this.loadUserJoinedMatches(); 
        this.loading = false;
        
        // Asynchronous synchronization: Matches finished loading, refresh the map markers!
        if (this.stadiums.length > 0 && this.map) {
          this.plotStadiumsOnMap();
        }

        console.log('Casual matches loaded (Ranked by AI):', this.matches);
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
      teamName: '',
      latitude: 0,
      longitude: 0,
      address: '',
      maxDistanceKm: 50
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
        this.matches = [createdMatch, ...this.matches]; // Force reference change so UI repaints list
        
        // INSTANT UI SYNC: Register User A as joined to Home Team (Team ID 1 is creator fallback)
        const homeId = createdMatch.homeTeamId || 1;
        this.joinedTeams = { ...this.joinedTeams, [createdMatch.id!]: homeId };
        
        this.closeCreateCasualMatch();
        // Reload teams to include the newly created team
        this.loadTeams();
        
        // Re-calculate all Pins to turn the just-booked Stadium marker to green instantly!
        if (this.map) {
          this.plotStadiumsOnMap();
        }

        // Open chat for the new team after teams have loaded
        if (createdMatch.homeTeamId && createdMatch.homeTeamId !== 1) {
          setTimeout(() => {
            this.chatComponent.openChatForMatch(createdMatch.id, createdMatch.homeTeamId);
          }, 1500); // Give teams time to load
        }
        
        this.cdr.detectChanges(); // Force UI update instantly
        alert('Casual match created successfully! You have automatically joined the home team.');
      },
      error: (err) => {
        console.error('Error creating casual match:', err);
        let errorMsg = 'Failed to create casual match';
        
        // Extract the explicit Java runtime exception message if it flowed through the Spring Boot ErrorHandler
        if (err.error && typeof err.error.message === 'string' && err.error.message.includes('LOCATION_BOOKED')) {
          errorMsg = err.error.message;
        } else if (err.error && typeof err.error === 'string' && err.error.includes('LOCATION_BOOKED')) {
          errorMsg = err.error;
        } else if (err.message && err.message.includes('LOCATION_BOOKED')) {
          errorMsg = err.message;
        }
        
        // Show the strict time-collision alert overlay instead of a generic failure
        alert(errorMsg);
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
    
    // Check if the side being joined already has a team by checking real names rather than hardcoded IDs
    const isHome = side === 'home';
    const teamId = isHome ? match.homeTeamId : match.awayTeamId;
    
    let hasTeam = false;
    if (teamId) {
      const team = this.teams.find(t => t.id === teamId);
      // If team exists and its name isn't generic 'Home/Away Team', it's a real created team
      if (team && team.name !== 'Home Team' && team.name !== 'Away Team') {
        hasTeam = true;
      }
    }
    
    // Logic: If team exists, force 'join' mode.
    if (hasTeam) {
      this.joinCasualMatchForm.teamOption = 'join';
      this.joinCasualMatchForm.existingTeamId = teamId!;
    } else {
      this.joinCasualMatchForm.teamOption = 'create';
    }
    
    this.joinCasualMatchForm.teamName = '';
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
          this.matches = [...this.matches]; // Force reference change for reactivity
        }
        
        // Get the team ID based on which side the user joined
        const joinedTeamId = this.joinCasualMatchForm.side === 'home' ? updatedMatch.homeTeamId : updatedMatch.awayTeamId;
        
        // Only set team ID if it's a valid team ID (not 1 or 2 which are placeholders)
        if (joinedTeamId && joinedTeamId !== 1 && joinedTeamId !== 2) {
          // Update state for INSTANT reactivity
          this.joinedTeams = { ...this.joinedTeams, [this.joinCasualMatchForm.matchId]: joinedTeamId };
          
          // Open chat for the joined team
          const teamIdToUse = joinedTeamId;
          setTimeout(() => {
            this.chatComponent.openChatForMatch(updatedMatch.id, teamIdToUse);
          }, 500);
        }
        
        // Reload teams to include newly created teams
        if (teamName && !this.sideHasExistingTeam) {
          console.log('Reloading teams after creating team:', teamName);
          this.loadTeams();
        }
        
        // Log the join interaction
        this.matchService.logInteraction(this.joinCasualMatchForm.matchId, 'JOINED').subscribe();
        
        this.closeJoinCasualMatch();
        this.cdr.detectChanges(); // Force UI update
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
    
    const isHome = this.joinCasualMatchForm.side === 'home';
    const teamId = isHome ? this.currentJoinMatch.homeTeamId : this.currentJoinMatch.awayTeamId;
    
    if (!teamId) return false;
    
    // A side has a team if we found it in the DB and it's not a generic placeholder
    const team = this.teams.find(t => t.id === teamId);
    if (team && team.name !== 'Home Team' && team.name !== 'Away Team') {
      return true;
    }
    
    return false;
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
        
        // Populate the joinedTeams Object
        const newJoinedTeams: { [key: number]: number } = {};
        joinedMatches.forEach(item => {
          newJoinedTeams[item.matchId] = item.teamId;
        });
        this.joinedTeams = newJoinedTeams;
        this.cdr.detectChanges(); // Ensure the top bar paints when data arrives
        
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
    const teamId = isHome ? match.homeTeamId : match.awayTeamId;
    
    // Look up the team in the teams array first (where the real name lives)
    const team = this.teams.find(t => t.id === teamId);
    if (team) {
      return team.name;
    }

    // Fallback to "Standard" names if it's truly a placeholder (1/2)
    if (!teamId || teamId === 1 || teamId === 2) {
      return isHome ? 'Home Team' : 'Away Team';
    }
    
    // Final fallback using the generic ID retriever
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
    return !!this.joinedTeams[matchId];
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
          this.matches = [...this.matches]; // Force reference change for reactivity
        }
        
        // Track which team the user joined
        this.joinedTeams = { ...this.joinedTeams, [match.id!]: teamId };
        console.log(`User joined match ${match.id} on team ${teamId}. joinedTeams:`, this.joinedTeams);
        
        const teamName = this.getTeamName(teamId);
        this.cdr.detectChanges(); // Force UI update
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
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
          this.matches = [...this.matches]; // Force reference change
        }
        
        // Remove from joined teams
        const newJoinedTeams = { ...this.joinedTeams };
        delete newJoinedTeams[match.id!];
        this.joinedTeams = newJoinedTeams;
        console.log(`User left match ${match.id}. joinedTeams:`, this.joinedTeams);
        
        // Clear chat if this was the active chat (check if it's team or match type)
        if (this.chatComponent.currentTeamId) {
          this.chatComponent.leaveTeamChat();
        } else if (this.chatComponent.currentMatchId) {
          this.chatComponent.leaveMatchChat();
        }
        
        this.cdr.detectChanges(); // Force UI update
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
    const teamId = this.joinedTeams[matchId];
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
    // We check the keys of our joinedTeams object
    return this.matches.filter(match => !!this.joinedTeams[match.id!]);
  }

  getTournamentName(match: Match): string {
    if (match.tournament && match.tournament.name) {
      return match.tournament.name;
    }
    return 'Friendly';
  }
}
