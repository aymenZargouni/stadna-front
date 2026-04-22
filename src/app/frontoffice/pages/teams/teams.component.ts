import { Component, OnDestroy, OnInit, AfterViewInit } from '@angular/core';
import Swal from 'sweetalert2';
import { Team } from './teams-models/team.model';
import { TeamService } from './team-services/team.service';
import { TeamMemberService } from './team-services/team-member.service';
import { AuthService } from '../../../auth/services/auth.service';
import { TeamMember, User } from './teams-models/team-member.model';
import { TeamRanking } from './teams-models/team-ranking.model';
import { TeamRankingService } from './team-services/team-ranking.service';
import { interval, Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { TeamExternalService } from './team-services/TeamExternalService';


// Leaflet typings
declare var L: any;

@Component({
  selector: 'app-teams',
  templateUrl: './teams.component.html',
})
export class TeamsComponent implements OnInit, OnDestroy, AfterViewInit {

  // ── TEAMS — ORIGINAL ──
  teams: Team[] = [];
  users: User[] = [];
  members: TeamMember[] = [];
  selectedTeamDetails: Team | null = null;
  showDetailsModal = false;
  selectedTeam: Team | null = null;
  availableUsers: User[] = [];

  // Team CRUD
  newTeam: Team = { name: '', latitude: undefined, longitude: undefined };
  editTeamId: number | null = null;
  showForm = false;

  // Member CRUD
  showModal = false;
  isEdit = false;
  newMember: Partial<TeamMember> = { userId: undefined, position: '' };
  editMemberId?: number;

  // Ranking
  rankings: TeamRanking[] = [];
  showRanking = false;
  showRankingModal = false;
  isRankingEdit = false;
  newRanking: TeamRanking = {
    teamId: 0, season: new Date().getFullYear(),
    points: 0, position: 0, matchesPlayed: 0, wins: 0, goalDifference: 0
  };
  editRankingId?: number;
  showHistoryModal = false;
  historyTeam: Team | null = null;
  teamHistory: any[] = [];
  historyLoading = false;
  // Explore & Join — ORIGINAL
  exploreTeams: any[] = [];
  nearbyTeams: any[] = [];
  pendingMembers: TeamMember[] = [];
  private statusPoll?: Subscription;
  private teamsPoll?: Subscription;
  lastStatus = '';
  showExplore = false;
  joinPosition = 'CM';

  // Cycle de vie — ORIGINAL
  showLinkMatchModal = false;
  teamToLink: Team | null = null;
  selectedMatchId: number | null = null;
  scheduledMatches: any[] = [];

  // ─ Dashboard ──
  showDashboard = false;
  dashboard: any = null;
  dashboardLoading = false;

  // ── Smart Calendar ──
  showCalendar = false;
  weeklyCalendar: any = null;
  calendarLoading = false;

  // ──  Map Explore ──
  showMapExplore = false;
  private exploreMap: any = null;
  private exploreMarkers: any[] = [];

  // ──  Map Create ──
  private createMap: any = null;
  selectedLocation: { lat: number; lng: number; label: string } | null = null;

  // ──  Available Players ──
  availablePlayers: any[] = [];
  showAvailablePlayers = false;

  // ── Géolocalisation utilisateur ──
  userLat: number | null = null;
  userLng: number | null = null;
  geoRadius = 10; // km
  matchHistory: any[] = [];
  currentYear = new Date().getFullYear();
  constructor(
    private teamService: TeamService,
    private memberService: TeamMemberService,
    public auth: AuthService,
    private rankingService: TeamRankingService,
    private externalService: TeamExternalService
  ) {}
  // External APIs
  teamLogo: any = null;
  teamMotivation: any = null;
  teamDescription: any = null;
  avatarMembers: any[] = [];
  teamWeather: any = null;
  showAvatarPanel = false;
  showMotivationCard = false;
  showDescriptionCard = false;
  showWeatherCard = false;
  descLoading = false;
  motivationLoading = false;
  weatherLoading = false;
  teamStrengths: Map<number, { strength: string; loading: boolean }> = new Map();
  mlRecommendations: any = null;
  mlLoading = false;
  ngOnInit(): void {
    this.loadTeams();
    this.loadUsers();
    this.startStatusPolling();
    this.startTeamsPolling();
    this.getUserLocation();
  }

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.statusPoll?.unsubscribe();
    this.teamsPoll?.unsubscribe();
    if (this.exploreMap) { this.exploreMap.remove(); this.exploreMap = null; }
    if (this.createMap)  { this.createMap.remove();  this.createMap  = null; }
  }

  // =========================================================
  //  GÉO — Position utilisateur
  // =========================================================

  getUserLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.userLat = pos.coords.latitude;
        this.userLng = pos.coords.longitude;
      },
      () => {
        // Tunis par défaut si refusé
        this.userLat = 36.8065;
        this.userLng = 10.1815;
      }
    );
  }

  // =========================================================
  //  USERS
  // =========================================================

  loadUsers() {
    this.auth.getAllUsers().subscribe({
      next: (res: User[]) => this.users = res,
      error: (err: any) => console.error(err)
    });
  }

  // =========================================================
  //  TEAMS
  // =========================================================

  loadTeams() {
    const userId = this.auth.session?.userId;
    if (!userId) return;
    this.teamService.getMyTeams(userId).subscribe({
      next: (res) => {
        this.teams = res;
        // Charger la force ML pour chaque équipe
        res.forEach(t => {
          if (t.id) this.loadStrengthForTeam(t.id);
        });
      },
      error: (err: any) => console.error(err)
    });
  }


  toggleCreateForm() {
    this.showForm = !this.showForm;
    if (this.showForm) {
      setTimeout(() => this.initCreateMap(), 300);
    } else {
      if (this.createMap) { this.createMap.remove(); this.createMap = null; }
    }
  }

  addTeam() {
    if (!this.newTeam.name?.trim()) return;
    if (this.selectedLocation) {
      this.newTeam.latitude  = this.selectedLocation.lat;
      this.newTeam.longitude = this.selectedLocation.lng;
    }
    this.teamService.create(this.newTeam).subscribe(() => {
      this.loadTeams();
      this.newTeam = { name: '', latitude: undefined, longitude: undefined };
      this.selectedLocation = null;
      this.showForm = false;
      if (this.createMap) { this.createMap.remove(); this.createMap = null; }
    });
  }

  startEdit(t: Team) {
    this.editTeamId = t.id!;
    this.newTeam = { ...t };
    this.showForm = true;
    setTimeout(() => this.initCreateMap(t.latitude, t.longitude), 300);
  }

  updateTeam() {
    if (!this.editTeamId) return;
    if (this.selectedLocation) {
      this.newTeam.latitude  = this.selectedLocation.lat;
      this.newTeam.longitude = this.selectedLocation.lng;
    }
    this.teamService.update(this.editTeamId, this.newTeam).subscribe(() => {
      this.loadTeams();
      this.cancelEdit();
    });
  }

  cancelEdit() {
    this.editTeamId = null;
    this.newTeam = { name: '' };
    this.selectedLocation = null;
    this.showForm = false;
    if (this.createMap) { this.createMap.remove(); this.createMap = null; }
  }

  deleteTeam(id: number) {
    if (!confirm('Delete team?')) return;
    this.teamService.delete(id).subscribe(() => this.loadTeams());
  }

  // =========================================================
  //  MAP CREATE
  // =========================================================

  initCreateMap(lat?: number | null, lng?: number | null) {
    if (typeof L === 'undefined') return;
    const el = document.getElementById('create-map');
    if (!el) return;

    if (this.createMap) { this.createMap.remove(); this.createMap = null; }

    const centerLat = lat || this.userLat || 36.8065;
    const centerLng = lng || this.userLng || 10.1815;

    this.createMap = L.map('create-map').setView([centerLat, centerLng], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.createMap);

    let marker: any = null;

    if (lat && lng) {
      marker = L.marker([lat, lng], { draggable: true }).addTo(this.createMap);
      this.selectedLocation = { lat, lng, label: 'Selected location' };
    }

    this.createMap.on('click', (e: any) => {
      const { lat: clickLat, lng: clickLng } = e.latlng;
      if (marker) { this.createMap.removeLayer(marker); }
      marker = L.marker([clickLat, clickLng], { draggable: true }).addTo(this.createMap);
      this.selectedLocation = { lat: clickLat, lng: clickLng, label: `${clickLat.toFixed(4)}, ${clickLng.toFixed(4)}` };

      marker.on('dragend', (ev: any) => {
        const p = ev.target.getLatLng();
        this.selectedLocation = { lat: p.lat, lng: p.lng, label: `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` };
      });
    });
  }

  // =========================================================
  //  EXPLORE
  // =========================================================

  toggleExplore() {
    this.showExplore = !this.showExplore;
    if (this.showExplore) {
      this.loadExploreTeams();
      setTimeout(() => this.initExploreMap(), 400);
    } else {
      if (this.exploreMap) { this.exploreMap.remove(); this.exploreMap = null; }
    }
  }

  loadExploreTeams() {
    if (this.userLat && this.userLng) {
      this.teamService.getNearbyTeams(this.userLat, this.userLng, this.geoRadius).subscribe({
        next: (res: any[]) => {
          this.nearbyTeams = res;
          this.exploreTeams = res;
          this.updateExploreMarkers();
        },
        error: () => {
          // fallback
          this.teamService.getExploreTeams().subscribe(res => {
            this.exploreTeams = res;
            this.nearbyTeams  = res;
            this.updateExploreMarkers();
          });
        }
      });
    } else {
      this.teamService.getExploreTeams().subscribe(res => {
        this.exploreTeams = res;
        this.nearbyTeams  = res;
        this.updateExploreMarkers();
      });
    }
  }

  initExploreMap() {
    if (typeof L === 'undefined') return;
    const el = document.getElementById('explore-map');
    if (!el) return;

    if (this.exploreMap) { this.exploreMap.remove(); this.exploreMap = null; }

    const lat = this.userLat || 36.8065;
    const lng = this.userLng || 10.1815;

    this.exploreMap = L.map('explore-map').setView([lat, lng], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(this.exploreMap);

    // Marker utilisateur
    L.circleMarker([lat, lng], {
      radius: 10, fillColor: '#10b981', color: '#fff',
      weight: 2, opacity: 1, fillOpacity: 0.9
    }).addTo(this.exploreMap).bindPopup('📍 You are here');

    // Cercle de recherche
    L.circle([lat, lng], {
      radius: this.geoRadius * 1000,
      color: '#10b981', fillColor: '#10b981', fillOpacity: 0.05, weight: 1
    }).addTo(this.exploreMap);

    this.updateExploreMarkers();
  }

  updateExploreMarkers() {
    if (!this.exploreMap) return;

    this.exploreMarkers.forEach(m => this.exploreMap.removeLayer(m));
    this.exploreMarkers = [];

    this.nearbyTeams.forEach((team: any) => {
      if (!team.latitude || !team.longitude) return;

      const spotsLeft   = team.spotsLeft ?? (7 - (team.memberCount || 0));
      const memberCount = team.memberCount || 0;
      const color       = spotsLeft <= 1 ? '#f59e0b' : '#3b82f6';

      const icon = L.divIcon({
        className: '',
        html: `<div style="
          background:${color};border:2px solid #fff;
          border-radius:50%;width:36px;height:36px;
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-weight:700;font-size:12px;
          box-shadow:0 2px 8px rgba(0,0,0,0.4)">
          ${memberCount}/7
        </div>`,
        iconSize: [36, 36], iconAnchor: [18, 18]
      });

      const distance = team.distanceKm != null ? `${team.distanceKm} km away` : '';

      const popupHtml = `
        <div style="min-width:200px;font-family:sans-serif">
          <p style="font-weight:700;font-size:14px;margin:0 0 4px">${team.name}</p>
          <p style="font-size:12px;color:#64748b;margin:0 0 8px">
            👑 ${team.captain?.username || 'No captain'} · ${distance}
          </p>
          <div style="display:flex;gap:8px;margin-bottom:8px">
            <span style="background:#f1f5f9;border-radius:4px;padding:2px 8px;font-size:11px">
              ${memberCount}/7 members
            </span>
            <span style="background:#dcfce7;border-radius:4px;padding:2px 8px;font-size:11px;color:#166534">
              ${spotsLeft} spot(s) left
            </span>
          </div>
          <select id="popup-pos-${team.id}" style="width:100%;margin-bottom:6px;padding:4px;border-radius:4px;border:1px solid #e2e8f0;font-size:12px">
            <option value="GK">GK — Goalkeeper</option>
            <option value="CB">CB — Center Back</option>
            <option value="CM" selected>CM — Midfielder</option>
            <option value="FW">FW — Forward</option>
          </select>
          <button onclick="window.angularJoinTeam(${team.id})"
            style="width:100%;background:#10b981;color:#fff;border:none;border-radius:6px;
            padding:8px;font-size:13px;font-weight:600;cursor:pointer">
            Send Join Request
          </button>
        </div>`;

      const marker = L.marker([team.latitude, team.longitude], { icon })
        .addTo(this.exploreMap)
        .bindPopup(popupHtml, { maxWidth: 240 });

      this.exploreMarkers.push(marker);
    });

    // Expose joinTeam to popup button
    (window as any).angularJoinTeam = (teamId: number) => {
      const team = this.nearbyTeams.find(t => t.id === teamId);
      if (!team) return;
      const posEl = document.getElementById(`popup-pos-${teamId}`) as HTMLSelectElement;
      if (posEl) this.joinPosition = posEl.value;
      this.joinTeam(team);
    };
  }

  // =========================================================
  //  JOIN TEAM — ORIGINAL INCHANGÉ
  // =========================================================

  joinTeam(team: any) {
    const userId = this.auth.session?.userId;
    if (!userId) return;

    const payload: Partial<TeamMember> = {
      teamId: team.id, userId, position: this.joinPosition, price: 5, isActive: false
    };

    this.memberService.requestJoin(payload).subscribe({
      next: () => {
        Swal.fire({ icon: 'success', title: 'Request sent!',
          text: 'Waiting for captain approval', timer: 1500, showConfirmButton: false,
          background: '#0f172a', color: '#fff' });
        this.loadExploreTeams();
      },
      error: (err: any) => {
        Swal.fire({ icon: 'error', title: 'Cannot join',
          text: err.error?.message || 'Error', background: '#0f172a', color: '#fff' });
      }
    });
  }

  // =========================================================
  //  MEMBERS
  // =========================================================

  selectTeam(team: Team) {
    this.selectedTeam = { ...team };
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
    this.loadPending();
    this.loadAvailablePlayers(team.id!);
    this.loadExternalData(team.id!);
    this.loadMlRecommendations();
  }

  back() {
    this.selectedTeam = null;
    this.members = [];
    this.rankings = [];
    this.pendingMembers = [];
    this.availablePlayers = [];
    this.showAvailablePlayers = false;
    this.teamLogo = null;
    this.teamMotivation = null;
    this.teamDescription = null;
    this.avatarMembers = [];
    this.teamWeather = null;
    this.showAvatarPanel = false;
    this.showMotivationCard = false;
    this.showDescriptionCard = false;
    this.matchHistory = [];
    this.mlRecommendations = null;
  }

  loadMembers(teamId: number) {
    this.memberService.getByTeam(teamId).subscribe(res => {
      this.members = res;
      const usedIds = res.map((m: TeamMember) => m.userId);
      this.availableUsers = this.users.filter(u => !usedIds.includes(u.id));
    });
  }

  loadPending() {
    if (!this.selectedTeam?.id) return;
    this.memberService.getPending(this.selectedTeam.id).subscribe(res => {
      this.pendingMembers = res;
    });
  }

  openAddMember() {
    if (this.members.length >= 7) { alert('Team is full'); return; }
    this.showModal = true;
    this.isEdit = false;
    this.newMember = { userId: undefined, position: '' };
  }

  openEditMember(m: TeamMember) {
    this.newMember = { ...m };
    this.editMemberId = m.id;
    this.showModal = true;
    this.isEdit = true;
  }

  saveMember() {
    if (!this.selectedTeam?.id) { Swal.fire('Error', 'No team selected', 'error'); return; }
    if (!this.newMember.userId) { Swal.fire('Warning', 'Please choose a player', 'warning'); return; }
    if (!this.newMember.position) { Swal.fire('Warning', 'Position required', 'warning'); return; }

    const payload: Partial<TeamMember> = {
      teamId: this.selectedTeam.id, userId: this.newMember.userId,
      position: this.newMember.position, price: 5, isActive: true
    };

    const request = this.isEdit
      ? this.memberService.update(this.editMemberId!, payload)
      : this.memberService.add(payload);

    request.subscribe({
      next: () => {
        Swal.fire({ icon: 'success', title: this.isEdit ? 'Member updated' : 'Member added',
          showConfirmButton: false, timer: 1500, background: '#0f172a', color: '#fff' });
        this.loadMembers(this.selectedTeam!.id!);
        this.closeModal();
      },
      error: (err: any) => {
        Swal.fire({ icon: 'error', title: 'Error',
          text: err.error?.message || 'Cannot add member',
          confirmButtonColor: '#ef4444', background: '#0f172a', color: '#fff' });
      }
    });
  }

  deleteMember(id: number) {
    if (!confirm('Delete member?')) return;
    this.memberService.delete(id).subscribe(() => this.loadMembers(this.selectedTeam!.id!));
  }

  closeModal() {
    this.showModal = false; this.isEdit = false;
    this.editMemberId = undefined;
    this.newMember = { userId: undefined, position: '' };
  }

  trackByMember(index: number, m: TeamMember) { return m.id; }

  // =========================================================
  //  AVAILABLE PLAYERS —
  // =========================================================

  loadAvailablePlayers(teamId: number) {
    this.teamService.getAvailablePlayers(teamId).subscribe({
      next: (res: any[]) => this.availablePlayers = res,
      error: () => this.availablePlayers = []
    });
  }

  toggleAvailablePlayers() {
    this.showAvailablePlayers = !this.showAvailablePlayers;
  }

  // =========================================================
  //  RANKINGS —
  // =========================================================

  loadRankings(teamId: number) {
    this.rankingService.getAll().subscribe({
      next: (res: TeamRanking[]) => this.rankings = res.filter(r => r.teamId === teamId),
      error: (err: any) => console.error(err)
    });
  }

  openAddRanking() {
    this.newRanking = { teamId: this.selectedTeam?.id || 0, season: new Date().getFullYear(),
      points: 0, position: 0, matchesPlayed: 0, wins: 0, goalDifference: 0 };
    this.editRankingId = undefined;
    this.showRankingModal = true;
    this.isRankingEdit = false;
  }

  openEditRanking(r: TeamRanking) {
    this.newRanking = { ...r };
    this.editRankingId = r.id;
    this.showRankingModal = true;
    this.isRankingEdit = true;
  }

  saveRanking() {
    if (!this.selectedTeam) return;
    const request = this.editRankingId
      ? this.rankingService.update(this.editRankingId, this.newRanking)
      : this.rankingService.create(this.newRanking);
    request.subscribe({
      next: () => this.loadRankings(this.selectedTeam!.id!),
      error: (err: any) => console.error(err)
    });
  }

  deleteRanking(id: number) {
    if (!confirm('Delete ranking?')) return;
    this.rankingService.delete(id).subscribe(() => this.loadRankings(this.selectedTeam!.id!));
  }

  openRanking(team: Team) {
    this.selectedTeam = { ...team };
    this.showRanking = true;
    this.loadRankings(team.id!);
  }

  closeRanking() { this.selectedTeam = null; this.showRanking = false; this.rankings = []; }

  trackByRanking(index: number, r: TeamRanking) { return r.id; }

  closeRankingModal() {
    this.showRankingModal = false; this.isRankingEdit = false; this.editRankingId = undefined;
    this.newRanking = { teamId: this.selectedTeam?.id || 0, season: new Date().getFullYear(),
      points: 0, position: 0, matchesPlayed: 0, wins: 0, goalDifference: 0 };
  }

  openTeamDetails(team: Team) {
    this.selectedTeamDetails = { ...team };
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
    this.showDetailsModal = true;
  }

  closeDetailsModal() {
    this.selectedTeamDetails = null; this.showDetailsModal = false;
    this.members = []; this.rankings = [];
  }

  isCaptainOfSelected(): boolean {
    return this.selectedTeam?.captainId === this.auth.session?.userId;
  }

  // =========================================================
  //  ACCEPT / REJECT —
  // =========================================================

  acceptMember(id: number) {
    this.memberService.accept(id).subscribe({
      next: () => {
        Swal.fire({ icon: 'success', title: 'Player accepted!', timer: 1200,
          showConfirmButton: false, background: '#0f172a', color: '#fff' });
        this.loadMembers(this.selectedTeam!.id!);
        this.loadPending();
      },
      error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot accept', 'error')
    });
  }

  rejectMember(id: number) {
    this.memberService.reject(id).subscribe({
      next: () => {
        Swal.fire({ icon: 'info', title: 'Request rejected', timer: 1200,
          showConfirmButton: false, background: '#0f172a', color: '#fff' });
        this.loadPending();
      },
      error: () => Swal.fire('Error', 'Cannot reject', 'error')
    });
  }

  // =========================================================
  //  POLLING
  // =========================================================

  startStatusPolling() {
    const userId = this.auth.session?.userId;
    if (!userId) return;

    this.memberService.getMyStatus(userId).subscribe(res => { this.lastStatus = res.status; });

    this.statusPoll = interval(8000)
      .pipe(switchMap(() => this.memberService.getMyStatus(userId)))
      .subscribe(res => {
        if (res.status === 'ACCEPTED' && this.lastStatus === 'PENDING') {
          this.lastStatus = 'ACCEPTED';
          Swal.fire({ icon: 'success', title: 'Request accepted!',
            text: `Welcome to ${res.teamName}!`, background: '#0f172a',
            color: '#fff', confirmButtonColor: '#10b981' });
          this.loadTeams(); this.loadExploreTeams();
        } else if (res.status === 'NONE' && this.lastStatus === 'PENDING') {
          this.lastStatus = 'NONE';
          Swal.fire({ icon: 'error', title: 'Request rejected',
            text: 'The captain rejected your join request.',
            background: '#0f172a', color: '#fff', confirmButtonColor: '#ef4444' });
          this.loadExploreTeams();
        } else { this.lastStatus = res.status; }
      });
  }

  startTeamsPolling() {
    this.teamsPoll = interval(10_000).subscribe(() => {
      this.loadTeams();
      if (this.selectedTeam) this.loadMembers(this.selectedTeam.id!);
    });
  }

  // =========================================================
  //  CYCLE DE VIE
  // =========================================================

  onStartMatch(team: Team) {
    Swal.fire({
      title: 'Start match?', text: `Team "${team.name}" → IN_MATCH`,
      icon: 'question', showCancelButton: true,
      confirmButtonText: 'Yes', cancelButtonText: 'Cancel',
      background: '#0f172a', color: '#fff', confirmButtonColor: '#f59e0b'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.teamService.startMatch(team.id!).subscribe({
        next: () => { Swal.fire({ icon: 'success', title: 'Match started!', timer: 1500,
          showConfirmButton: false, background: '#0f172a', color: '#fff' }); this.loadTeams(); },
        error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot start', 'error')
      });
    });
  }

  onCloseTeam(team: Team) {
    Swal.fire({
      title: 'Reset team?', text: 'Members released. Team enters BUILDING mode.',
      icon: 'warning', showCancelButton: true,
      confirmButtonText: 'Yes', cancelButtonText: 'Cancel',
      background: '#0f172a', color: '#fff', confirmButtonColor: '#ef4444'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.teamService.closeTeam(team.id!).subscribe({
        next: () => { Swal.fire({ icon: 'success', title: 'Team reset', timer: 2000,
          showConfirmButton: false, background: '#0f172a', color: '#fff' }); this.loadTeams(); },
        error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot reset', 'error')
      });
    });
  }

  openLinkMatch(team: Team) {
    this.teamToLink = team; this.selectedMatchId = null;
    this.loadScheduledMatches(); this.showLinkMatchModal = true;
  }

  loadScheduledMatches() {
    this.teamService.getScheduledMatches().subscribe({
      next: (res: any[]) => this.scheduledMatches = res,
      error: (err: any) => console.error(err)
    });
  }

  confirmLinkMatch() {
    if (!this.teamToLink?.id || !this.selectedMatchId) {
      Swal.fire('Warning', 'Please select a match', 'warning'); return;
    }
    this.teamService.linkMatch(this.teamToLink.id, this.selectedMatchId).subscribe({
      next: () => {
        Swal.fire({ icon: 'success', title: 'Match linked!', timer: 1500,
          showConfirmButton: false, background: '#0f172a', color: '#fff' });
        this.showLinkMatchModal = false; this.teamToLink = null;
        this.selectedMatchId = null; this.loadTeams();
      },
      error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot link', 'error')
    });
  }

  // =========================================================
  //  DASHBOARD
  // =========================================================

  toggleDashboard() {
    this.showDashboard = !this.showDashboard;
    if (this.showDashboard && !this.dashboard) this.loadDashboard();
  }

  loadDashboard() {
    this.dashboardLoading = true;
    this.teamService.getDashboard().subscribe({
      next: (res: any) => { this.dashboard = res; this.dashboardLoading = false; },
      error: () => { this.dashboardLoading = false; }
    });
  }

  // =========================================================
  //  SMART CALENDAR
  // =========================================================

  toggleCalendar() {
    this.showCalendar = !this.showCalendar;
    if (this.showCalendar) this.loadWeeklyCalendar();
  }

  loadWeeklyCalendar() {
    this.calendarLoading = true;
    this.teamService.getWeeklyCalendar().subscribe({
      next: (res: any) => { this.weeklyCalendar = res; this.calendarLoading = false; },
      error: () => { this.calendarLoading = false; }
    });
  }

  getHeatmapColor(freeCount: number, total: number = 6): string {
    if (!total || total === 0) return 'bg-white/5 text-slate-400 border-white/10';
    const ratio = freeCount / total;

    if (ratio >= 0.7)
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/20';
    if (ratio >= 0.4)
      return 'bg-amber-500/20 text-amber-300 border-amber-400/20';
    if (ratio > 0)
      return 'bg-red-500/20 text-red-300 border-red-400/20';
    return 'bg-red-500/30 text-red-200 border-red-400/30'; // 0 joueurs libres
  }

  // Pourcentage pour la barre de progression
  getHeatmapPct(freeCount: number, total: number = 6): number {
    if (!total || total === 0) return 0;
    return Math.round((freeCount / total) * 100);
  }

  // Couleur de la barre de progression
  getHeatmapBarColor(freeCount: number, total: number = 6): string {
    if (!total || total === 0) return 'bg-slate-500';
    const ratio = freeCount / total;
    if (ratio >= 0.7) return 'bg-emerald-400';
    if (ratio >= 0.4) return 'bg-amber-400';
    return 'bg-red-400';
  }


  // =========================================================
  //  HELPERS
  // =========================================================

  getStatusColor(status: string | undefined | null): string {
    switch (status) {
      case 'ACTIVE':   return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
      case 'BUILDING': return 'border-blue-400/40 bg-blue-500/15 text-blue-200';
      case 'IN_MATCH': return 'border-amber-400/40 bg-amber-500/15 text-amber-200';
      case 'CLOSED':   return 'border-red-400/30 bg-red-500/10 text-red-200';
      default:         return 'border-white/10 bg-white/5 text-slate-200';
    }
  }

  getStatusLabel(status: string | undefined | null): string {
    switch (status) {
      case 'ACTIVE':   return '🟢 Active';
      case 'BUILDING': return '🔨 Building';
      case 'IN_MATCH': return '🔴 In Match';
      case 'CLOSED':   return '⛔ Closed';
      default:         return '—';
    }
  }
  getReadinessLabel(score: number): string {
    if (score >= 100) return '✅ Ready';
    if (score >= 70)  return '🔶 Almost ready';
    return '🔴 Incomplete';
  }

  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }
  get availablePlayerIds(): string {
    return this.availablePlayers.map((p: any) => '#' + p.userId).join(', ');
  }
  get heatmapKeys(): string[] {
    return this.weeklyCalendar?.heatmap
      ? Object.keys(this.weeklyCalendar.heatmap)
      : [];
  }


  statCards() {
    const d = this.dashboard;
    return [
      { label:'Total équipes', val:d.totalTeams,       icon:'👥', color:'text-white',       border:'border-white/10' },
      { label:'Prêtes 7/7',    val:d.readyTeams,       icon:'✅', color:'text-emerald-400', border:'border-emerald-400/20' },
      { label:'En match',      val:d.inMatchTeams,     icon:'⚽', color:'text-amber-400',   border:'border-amber-400/20' },
      { label:'En recrutement',val:d.buildingTeams,    icon:'🔨', color:'text-blue-400',    border:'border-blue-400/20' },
      { label:'Matchs joués',  val:d.matchesPlayed,    icon:'🏆', color:'text-violet-400',  border:'border-violet-400/20' },
      { label:'Programmés',    val:d.matchesScheduled, icon:'📅', color:'text-white',        border:'border-white/10' },
      { label:'Joueurs actifs',val:d.availablePlayers, icon:'🧍', color:'text-teal-400',    border:'border-teal-400/20' },
      { label:'7 prochains j.',val:d.upcomingMatches,  icon:'🗓', color:'text-white',        border:'border-white/10' },
    ];
  }

  statusBars() {
    const total = this.dashboard.totalTeams || 1;
    return [
      { label:'Active',    val:this.dashboard.activeTeams,   pct:(this.dashboard.activeTeams/total*100)+'%',   color:'bg-emerald-500' },
      { label:'Building',  val:this.dashboard.buildingTeams, pct:(this.dashboard.buildingTeams/total*100)+'%', color:'bg-blue-500' },
      { label:'In match',  val:this.dashboard.inMatchTeams,  pct:(this.dashboard.inMatchTeams/total*100)+'%',  color:'bg-amber-500' },
      { label:'Closed',    val:this.dashboard.closedTeams,   pct:(this.dashboard.closedTeams/total*100)+'%',   color:'bg-slate-500' },
    ];
  }
  loadExternalData(teamId: number) {
    // Logo (immédiat, juste une URL)
    this.externalService.getLogo(teamId).subscribe({
      next: (res) => this.teamLogo = res,
      error: () => this.teamLogo = null
    });

    // Avatars membres
    this.externalService.getAvatarMembers(teamId).subscribe({
      next: (res) => this.avatarMembers = res,
      error: () => this.avatarMembers = []
    });

    // Météo
    this.externalService.getWeather(teamId).subscribe({
      next: (res) => this.teamWeather = res,
      error: () => this.teamWeather = null
    });
  }

  loadMotivation() {
    if (!this.selectedTeam?.id) return;
    this.motivationLoading = true;
    this.showMotivationCard = true;
    this.externalService.getMotivation(this.selectedTeam.id).subscribe({
      next: (res) => { this.teamMotivation = res; this.motivationLoading = false; },
      error: () => { this.motivationLoading = false; }
    });
  }

  loadDescription() {
    if (!this.selectedTeam?.id) return;
    this.descLoading = true;
    this.showDescriptionCard = true;
    this.externalService.generateDescription(this.selectedTeam.id).subscribe({
      next: (res) => { this.teamDescription = res; this.descLoading = false; },
      error: () => { this.descLoading = false; }
    });
  }

  toggleAvatarPanel() {
    this.showAvatarPanel = !this.showAvatarPanel;
  }

  getPositionIcon(pos: string): string {
    switch (pos) {
      case 'GK': return '🧤';
      case 'CB': return '🛡️';
      case 'CM': return '⚙️';
      case 'FW': return '⚡';
      default:   return '👟';
    }
  }

  getPositionColor(pos: string): string {
    switch (pos) {
      case 'GK': return 'border-violet-400/30 bg-violet-500/10 text-violet-200';
      case 'CB': return 'border-blue-400/30 bg-blue-500/10 text-blue-200';
      case 'CM': return 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200';
      case 'FW': return 'border-amber-400/30 bg-amber-500/10 text-amber-200';
      default:   return 'border-white/10 bg-white/5 text-slate-200';
    }
  }
  getTeamName(teamId: number): string {
    const team = this.teams.find(t => t.id === teamId);
    return team?.name || `Équipe #${teamId}`;
  }
  loadStrengthForTeam(teamId: number) {
    // Marquer comme loading
    this.teamStrengths.set(teamId, { strength: '...', loading: true });

    this.teamService.getStrength(teamId).subscribe({
      next: (res: any) => {
        this.teamStrengths.set(teamId, {
          strength: res.strength || 'No data',
          loading:  false
        });
      },
      error: () => {
        this.teamStrengths.set(teamId, { strength: 'N/A', loading: false });
      }
    });
  }

  getTeamStrength(teamId: number): string {
    return this.teamStrengths.get(teamId)?.strength || '';
  }

  isStrengthLoading(teamId: number): boolean {
    return this.teamStrengths.get(teamId)?.loading ?? false;
  }

  // Couleur du badge selon la prédiction ML
  getStrengthClass(teamId: number): string {
    const s = this.getTeamStrength(teamId);
    switch (s) {
      case 'Strong': return 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30 border-emerald-400/20';
      case 'Medium': return 'bg-amber-500/15 text-amber-300 ring-amber-400/30 border-amber-400/20';
      case 'Weak':   return 'bg-red-500/15 text-red-300 ring-red-400/30 border-red-400/20';
      default:       return 'bg-white/5 text-slate-400 ring-white/10 border-white/10';
    }
  }

  getStrengthEmoji(teamId: number): string {
    const s = this.getTeamStrength(teamId);
    switch (s) {
      case 'Strong': return '🔥';
      case 'Medium': return '⚖️';
      case 'Weak':   return '🥶';
      default:       return '—';
    }
  }
  loadMatchHistory() {
    const userId = this.auth.session?.userId;
    if (!userId) return;
    this.teamService.getUserHistory(userId).subscribe({
      next: (res) => this.matchHistory = res,
      error: () => this.matchHistory = []
    });
  }

  openHistory(team: Team) {
    this.historyTeam = team;
    this.showHistoryModal = true;
    this.historyLoading = true;
    this.teamService.getTeamHistory(team.id!).subscribe({
      next: (res) => {
        this.teamHistory = res;
        this.historyLoading = false;
      },
      error: () => {
        this.teamHistory = [];
        this.historyLoading = false;
      }
    });
  }

  closeHistory() {
    this.showHistoryModal = false;
    this.historyTeam = null;
    this.teamHistory = [];
  }
  loadMlRecommendations() {
    if (!this.selectedTeam?.id) return;
    this.mlLoading = true;
    this.teamService.getMlRecommendations(this.selectedTeam.id).subscribe({
      next: (res) => { this.mlRecommendations = res; this.mlLoading = false; },
      error: () => { this.mlLoading = false; }
    });
  }
}
