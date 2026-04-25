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
import { AlertService } from '../../../shared/services/alert.service';
import { AlertModalComponent } from '../../../shared/components/alert-modal/alert-modal.component';

@Component({
  selector: 'app-match-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ChatModule, AlertModalComponent],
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
    stadiumId: null as number | null
  };

  // User Preference Onboarding
  showPreferenceModal = false;
  preferenceForm: any = {
    skillLevel: SkillLevel.BEGINNER,
    preferredPosition: 'CM',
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
    public alertService: AlertService,
    private cdr: ChangeDetectorRef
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
      // Wait for DOM to update with map-container
      setTimeout(() => {
        if (!this.map) {
          this.initMap();
          this.loadStadiums();
        } else {
          this.map.invalidateSize();
        }
      }, 100);
    } else {
      this.loadMatches();
    }
  }

  get minMatchDate(): string {
    const now = new Date();
    // Format: YYYY-MM-DDThh:mm
    return now.toISOString().slice(0, 16);
  }

  ngAfterViewInit(): void {
    // Initial load for whichever tab is default
    if (this.activeTab === 'casual') {
      this.initMap();
      this.loadStadiums();
    }
    this.checkUserProfile();
  }

  initMap(): void {
    this.map = L.map('map-container').setView([36.8065, 10.1815], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);
  }

  loadStadiums(): void {
    this.stadiumService.getAllStadiums().subscribe({
      next: (stadiums: Stadium[]) => {
        this.stadiums = stadiums;
        this.plotStadiumsOnMap();
      },
      error: (err: any) => console.error('Error loading stadiums:', err)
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
          const isCreator = activeMatch.creatorUserId === this.currentUserId;
          const isParticipant = this.hasUserParticipated(activeMatch.id!);
          
          marker.bindPopup(`
            <div class="text-center p-2">
              <h3 class="font-bold text-lg text-slate-800">${stadium.name}</h3>
              <p class="text-xs font-bold text-green-600 mb-2">⚽ Active Match is Live Here!</p>
              ${isParticipant ? 
                `<div class="mt-2 inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-200">
                  ✓ Participated
                </div>` :
                isCreator ?
                `<div class="mb-2">
                   <p class="text-[10px] font-semibold text-slate-500 italic mb-1">You created this match</p>
                   <button id="stadium-btn-${stadium.id}" class="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-1 px-4 rounded w-full">
                     Join Back
                   </button>
                 </div>` :
                `<button id="stadium-btn-${stadium.id}" class="mt-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-1 px-4 rounded w-full">
                  Join Match
                </button>`
              }
            </div>
          `);

          marker.on('popupopen', () => {
            if (!isParticipant) {
              const btn = document.getElementById(`stadium-btn-${stadium.id}`);
              if (btn) {
                btn.addEventListener('click', () => {
                  this.openJoinCasualMatch(activeMatch, 'home');
                });
              }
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
      this.alertService.showAlert('Access Denied', 'Please login to create a casual match');
      return;
    }
    
    // Auto-fill coordinates and stadium ID from the Clicked Stadium Pin!
    this.showCreateCasualMatch = true;
    this.casualMatchForm.stadiumId = stadium.id || null;
    this.casualMatchForm.address = stadium.name + ', ' + stadium.location;
    this.casualMatchForm.latitude = stadium.latitude!;
    this.casualMatchForm.longitude = stadium.longitude!;
    this.cdr.detectChanges();
  }

  checkUserProfile(): void {
    console.log('[MatchList] Checking user profile. currentUserId:', this.currentUserId, 'isAuthenticated:', this.authService.isAuthenticated);
    if (!this.currentUserId || !this.authService.isAuthenticated) {
      console.log('[MatchList] Skipping profile check - user not identified or not authenticated');
      return;
    }
    
    this.matchService.getUserProfile(this.currentUserId).subscribe({
      next: (profile) => {
        console.log('[MatchList] User profile found:', profile);
      },
      error: (err) => {
        if (err.status === 404) {
          console.log('[MatchList] User profile not found (404), opening preference onboarding');
          this.showPreferenceModal = true;
          this.tryGetGeolocation();
          this.cdr.detectChanges();
        } else {
          console.error('[MatchList] Error checking user profile:', err);
        }
      }
    });
  }

  openPreferences(): void {
    this.showPreferenceModal = true;
    if (!this.preferenceForm.latitude || this.preferenceForm.latitude === 36.8065) {
      this.tryGetGeolocation();
    }
    this.cdr.detectChanges();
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
    const profileData = {
      userId: this.currentUserId!,
      ...this.preferenceForm
    };
    this.matchService.saveUserProfile(profileData).subscribe({
      next: () => {
        this.showPreferenceModal = false;
        this.loadCasualMatches(); // Reload with recommendations
        this.alertService.showAlert('Success', 'Preferences saved successfully!', 'success');
      },
      error: (err) => {
        console.error('Error saving preferences:', err);
        this.alertService.showAlert('Error', 'Failed to save preferences');
      }
    });
  }

  loadCasualMatches(): void {
    this.loading = true;
    this.error = null;
    
    const fetch$ = this.currentUserId 
      ? this.matchService.getRecommendedMatches(this.currentUserId)
      : this.matchService.getCasualMatches();

    fetch$.subscribe({
      next: (matches) => {
        this.matches = matches;
        this.loadUserJoinedMatches(); 
        this.loading = false;
        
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
      this.alertService.showAlert('Access Denied', 'Please login to create a casual match');
      return;
    }
    
    // Ensure stadiums are loaded
    if (this.stadiums.length === 0) {
      this.loadStadiums();
    }
    
    this.showCreateCasualMatch = true;
  }

  onStadiumChange(): void {
    const stadium = this.stadiums.find(s => s.id === this.casualMatchForm.stadiumId);
    if (stadium) {
      this.casualMatchForm.address = stadium.name + ', ' + stadium.location;
      this.casualMatchForm.latitude = stadium.latitude!;
      this.casualMatchForm.longitude = stadium.longitude!;
    }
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
      stadiumId: null
    };
  }

  submitCreateCasualMatch(): void {
    // 1. Stadium Validation
    if (!this.casualMatchForm.stadiumId) {
      this.alertService.showAlert('Validation Error', 'Please select a stadium for your match. You can do this by clicking a pin on the map or using the dropdown.');
      return;
    }

    // 2. Team Name Validation
    if (!this.casualMatchForm.teamName || this.casualMatchForm.teamName.trim() === '') {
      this.alertService.showAlert('Validation Error', 'Please provide a name for your team.');
      return;
    }

    // 3. Date Validation
    if (!this.casualMatchForm.matchDate) {
      this.alertService.showAlert('Validation Error', 'Please select a date and time for the match.');
      return;
    }

    // 4. Privacy Validation (If private, must have a code)
    if (this.casualMatchForm.isPrivate && (!this.casualMatchForm.matchCode || this.casualMatchForm.matchCode.trim() === '')) {
      this.alertService.showAlert('Validation Error', 'Private matches require an access code so you can share it with your friends.');
      return;
    }

    const matchData = {
      ...this.casualMatchForm,
      creatorUserId: this.currentUserId!
    };

    this.matchService.createCasualMatch(matchData).subscribe({
      next: (createdMatch) => {
        this.matches = [createdMatch, ...this.matches]; // Force reference change so UI repaints list
        
        const homeId = createdMatch.homeTeamId || 1;
        this.joinedTeams = { ...this.joinedTeams, [createdMatch.id!]: homeId };
        
        this.closeCreateCasualMatch();
        this.loadTeams();
        
        if (this.map) {
          this.plotStadiumsOnMap();
        }

        if (createdMatch.homeTeamId && createdMatch.homeTeamId !== 1) {
          setTimeout(() => {
            this.chatComponent.openChatForMatch(createdMatch.id, createdMatch.homeTeamId);
          }, 1500); 
        }
        
        this.cdr.detectChanges(); 
        this.alertService.showAlert('Success', 'Casual match created successfully! You have automatically joined the home team.', 'success');
      },
      error: (err) => {
        console.error('Error creating casual match:', err);
        let errorMsg = 'Failed to create casual match';
        let errorTitle = 'Booking Failed';
        
        if (err.error && typeof err.error.message === 'string') {
          if (err.error.message.includes('LOCATION_BOOKED')) errorMsg = "Another active match is already scheduled at this stadium during this time block.";
          if (err.error.message.includes('USER_CONFLICT')) errorMsg = "You are already participating in another match within a 2-hour window of this time.";
          if (err.error.message.includes('PAST_DATE')) errorMsg = "Cannot create a match in the past. Please select a future date and time.";
        }
        
        this.alertService.showAlert(errorTitle, errorMsg);
      }
    });
  }

  openJoinCasualMatch(match: Match, side: 'home' | 'away'): void {
    if (!this.authService.isAuthenticated) {
      this.alertService.showAlert('Access Denied', 'Please log in to join a match');
      return;
    }

    this.joinCasualMatchForm.matchId = match.id!;
    this.joinCasualMatchForm.side = side;
    this.joinCasualMatchForm.matchCode = '';
    
    // Check if the side being joined already has a team by checking real names 
    const isHome = side === 'home';
    const teamId = isHome ? match.homeTeamId : match.awayTeamId;
    
    let hasTeam = false;
    if (teamId) {
      const team = this.teams.find(t => t.id === teamId);
      if (team && team.name !== 'Home Team' && team.name !== 'Away Team') {
        hasTeam = true;
      }
    }
    
    this.joinCasualMatchForm.teamOption = hasTeam ? 'join' : 'create';
    this.joinCasualMatchForm.teamName = '';
    this.joinCasualMatchForm.existingTeamId = teamId || 0;
    
    this.showJoinCasualMatch = true;
    this.cdr.detectChanges();
  }

  closeJoinCasualMatch(): void {
    this.showJoinCasualMatch = false;
  }

  submitJoinCasualMatch(): void {
    const isCreating = this.joinCasualMatchForm.teamOption === 'create';
    const teamName = this.joinCasualMatchForm.teamName;

    if (isCreating && !teamName) {
      this.alertService.showAlert('Validation Error', 'Please provide a name for your team');
      return;
    }

    this.matchService.joinCasualMatch(
      this.joinCasualMatchForm.matchId,
      this.joinCasualMatchForm.side,
      this.joinCasualMatchForm.matchCode,
      isCreating ? undefined : teamName
    ).subscribe({
      next: (updatedMatch) => {
        const index = this.matches.findIndex(m => m.id === this.joinCasualMatchForm.matchId);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
          this.matches = [...this.matches]; 
        }
        
        const joinedTeamId = this.joinCasualMatchForm.side === 'home' ? updatedMatch.homeTeamId : updatedMatch.awayTeamId;
        this.joinedTeams = { ...this.joinedTeams, [this.joinCasualMatchForm.matchId]: (joinedTeamId || 1) };
        
        if (isCreating) {
          this.loadTeams();
        }
        
        this.matchService.logInteraction(this.joinCasualMatchForm.matchId, 'JOINED').subscribe();
        
        // RE-PLOT MAP to update participation badges
        if (this.map) {
          this.plotStadiumsOnMap();
        }
        
        this.closeJoinCasualMatch();
        this.cdr.detectChanges(); 
        this.alertService.showAlert('Joined', `You joined the ${this.joinCasualMatchForm.side} team!`, 'success');
      },
      error: (err) => {
        let errorMsg = 'Failed to join match. Please try again.';
        let errorTitle = 'Join Failed';

        if (err.error && typeof err.error.message === 'string') {
          const msg = err.error.message;
          if (msg.includes('ALREADY_PARTICIPATING')) {
            errorMsg = "You are already a participant in this match.";
            // Rectify out-of-sync UI state immediately
            this.joinedTeams = { ...this.joinedTeams, [this.joinCasualMatchForm.matchId]: 1 };
            this.cdr.detectChanges();
          }
          else if (msg.includes('USER_CONFLICT')) errorMsg = "You are already participating in another match within a 2-hour window of this time.";
          else if (msg.includes('CREATOR_RESTRICTION')) errorMsg = "You are the creator of this match and are already in the home team.";
        }

        this.alertService.showAlert(errorTitle, errorMsg);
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
    if (!this.currentJoinMatch) return false;
    return !!(this.currentJoinMatch.homeTeamId || this.currentJoinMatch.awayTeamId);
  }

  get sideHasExistingTeam(): boolean {
    if (!this.currentJoinMatch) return false;
    const teamId = this.joinCasualMatchForm.side === 'home' ? this.currentJoinMatch.homeTeamId : this.currentJoinMatch.awayTeamId;
    if (!teamId) return false;
    const team = this.teams.find(t => t.id === teamId);
    return !!(team && team.name !== 'Home Team' && team.name !== 'Away Team');
  }

  get homeTeamName(): string {
    return this.getTeamNameForMatch(this.currentJoinMatch || undefined, true);
  }

  get awayTeamName(): string {
    return this.getTeamNameForMatch(this.currentJoinMatch || undefined, false);
  }

  get homeTeamIdValue(): number {
    return this.currentJoinMatch ? this.currentJoinMatch.homeTeamId : 0;
  }

  get awayTeamIdValue(): number {
    return this.currentJoinMatch ? this.currentJoinMatch.awayTeamId : 0;
  }

  getCurrentUserId(): void {
    const currentUser = this.authService.session;
    console.log('[MatchList] Syncing user session:', currentUser);
    
    if (currentUser && this.authService.isAuthenticated) {
      this.currentUserId = currentUser.userId;
      // Re-check profile now that we have the ID
      this.checkUserProfile();
    } else {
      this.currentUserId = null;
    }
  }

  loadMatches(): void {
    this.loading = true;
    this.error = null;
    this.matchService.getAll().subscribe({
      next: (matches) => {
        this.matches = matches.filter(m => m.matchType !== 'CASUAL');
        this.loading = false;
        console.log('Matches loaded successfully:', this.matches);
      },
      error: (err) => {
        this.error = 'Failed to load matches. Please try again later.';
        this.loading = false;
        console.error('Error loading matches:', err);
      }
    });
  }

  loadTeams(): void {
    console.log('Loading teams...');
    this.teamService.getAll().subscribe({
      next: (teams) => {
        this.teams = teams;
        console.log('Teams loaded successfully:', teams);
      },
      error: (err) => {
        console.error('Error loading teams:', err);
      }
    });
  }

  loadUserJoinedMatches(): void {
    if (!this.currentUserId) return;

    this.matchService.getUserJoinedMatches(this.currentUserId).subscribe({
      next: (joinedMatches) => {
        const newJoinedTeams: { [key: number]: number } = {};
        joinedMatches.forEach(item => {
          if (item.matchId) {
            newJoinedTeams[Number(item.matchId)] = Number(item.teamId);
          }
        });
        this.joinedTeams = newJoinedTeams;
        this.cdr.detectChanges(); 
        console.log('[MatchList] Local participation state updated:', this.joinedTeams);
        console.log('Participated matches count:', this.getUserParticipatedMatches().length);
      },
      error: (err) => console.error('Error loading user joined matches:', err)
    });
  }

  onSearch(): void {
    if (this.searchTerm.trim()) {
      this.matchService.searchByTeamName(this.searchTerm).subscribe({
        next: (matches) => {
          this.matches = matches;
        },
        error: (err) => {
          console.error('Search error:', err);
          this.error = 'Failed to search matches';
        }
      });
    } else {
      this.loadMatches();
    }
  }

  onFilterChange(): void {
    const filters: any = {};
    if (this.selectedStatus) filters.status = this.selectedStatus;
    if (this.selectedAvailability === 'available' || this.selectedAvailability === 'full') filters.availability = this.selectedAvailability;
    
    if (Object.keys(filters).length > 0 || this.searchTerm) {
      if (this.searchTerm) filters.teamSearch = this.searchTerm;
      this.matchService.getMatchesWithFilters(filters).subscribe({
        next: (matches) => this.matches = matches,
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
    this.searchTerm = '';
    this.selectedStatus = '';
    this.selectedAvailability = '';
    this.loadMatches();
  }

  getTeamName(teamId: number): string {
    const team = this.teams.find(t => t.id === teamId);
    return team ? team.name : `Team ${teamId}`;
  }

  getTeamNameForMatch(match: Match | undefined, isHome: boolean): string {
    if (!match) return isHome ? 'Home Team' : 'Away Team';
    const teamId = isHome ? match.homeTeamId : match.awayTeamId;
    const transientName = isHome ? match.homeTeamName : match.awayTeamName;
    
    if (teamId) {
      const teamFromDb = this.teams.find(t => t.id === teamId);
      if (teamFromDb && teamFromDb.name) return teamFromDb.name;
    }
    if (transientName) return transientName;
    return isHome ? 'Home Team' : 'Away Team';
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

  getHomeTeamSpotsAvailable(match: Match): number {
    return (match.maxPlayersPerTeam || 11) - (match.homeTeamParticipants || 0);
  }

  getAwayTeamSpotsAvailable(match: Match): number {
    return (match.maxPlayersPerTeam || 11) - (match.awayTeamParticipants || 0);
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
    if (!matchId) return false;
    return !!this.joinedTeams[matchId] || !!this.joinedTeams[String(matchId) as any];
  }

  joinMatch(match: Match, teamId: number): void {
    if (!this.authService.isAuthenticated) {
      this.alertService.showAlert('Access Denied', 'Please login to participate in matches');
      return;
    }

    this.matchService.joinMatch(match.id!, teamId).subscribe({
      next: (updatedMatch) => {
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
          this.matches = [...this.matches];
        }
        
        this.joinedTeams = { ...this.joinedTeams, [match.id!]: teamId };
        const teamName = this.getTeamName(teamId);
        this.cdr.detectChanges();
        this.alertService.showAlert('Success', `You have successfully joined ${teamName}`, 'success');
      },
      error: (err) => {
        let errorMsg = err.error?.message || 'Please try again.';
        if (errorMsg.includes('ALREADY_PARTICIPATING')) {
          errorMsg = "You are already a participant in this match.";
          this.joinedTeams = { ...this.joinedTeams, [match.id!]: teamId };
          this.cdr.detectChanges();
        }
        this.alertService.showAlert('Join Failed', errorMsg);
      }
    });
  }

  leaveMatch(match: Match): void {
    this.matchService.leaveMatch(match.id!).subscribe({
      next: (updatedMatch) => {
        const index = this.matches.findIndex(m => m.id === match.id);
        if (index !== -1) {
          this.matches[index] = updatedMatch;
          this.matches = [...this.matches];
        }
        
        const newJoinedTeams = { ...this.joinedTeams };
        delete newJoinedTeams[match.id!];
        this.joinedTeams = newJoinedTeams;
        
        if (this.chatComponent.currentTeamId) this.chatComponent.leaveTeamChat();
        else if (this.chatComponent.currentMatchId) this.chatComponent.leaveMatchChat();
        
        // RE-PLOT MAP to update participation buttons
        if (this.map && this.activeTab === 'casual') {
          this.plotStadiumsOnMap();
        }
        
        this.cdr.detectChanges();
        this.alertService.showAlert('Success', 'You have left the match', 'success');
      },
      error: (err) => {
        this.alertService.showAlert('Error', 'Failed to leave match');
        console.error('Error leaving match:', err);
      }
    });
  }

  getJoinedTeamName(matchId: number): string {
    const teamId = this.joinedTeams[matchId];
    if (teamId) {
      const match = this.matches.find(m => m.id === matchId);
      if (match) return this.getTeamNameForMatch(match, teamId === match.homeTeamId);
    }
    return '';
  }

  getUserParticipatedMatches(): Match[] {
    return this.matches.filter(match => !!this.joinedTeams[match.id!]);
  }

  getTournamentName(match: Match): string {
    if (match.tournament && match.tournament.name) return match.tournament.name;
    return 'Friendly';
  }
}
