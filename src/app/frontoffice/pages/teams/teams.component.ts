import { Component, OnDestroy, OnInit } from '@angular/core';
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

@Component({
  selector: 'app-teams',
  templateUrl: './teams.component.html',
})
export class TeamsComponent implements OnInit, OnDestroy {

  // ── TEAMS ──
  teams: Team[] = [];
  users: User[] = [];
  members: TeamMember[] = [];
  selectedTeamDetails: Team | null = null;
  showDetailsModal = false;
  selectedTeam: Team | null = null;
  availableUsers: User[] = [];

  // Team CRUD
  newTeam: Team = { name: '' };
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
  isEditRanking = false;
  showRankingModal = false;
  isRankingEdit = false;
  newRanking: TeamRanking = {
    teamId: 0,
    season: new Date().getFullYear(),
    points: 0,
    position: 0,
    matchesPlayed: 0,
    wins: 0,
    goalDifference: 0
  };
  editRankingId?: number;

  // Explore
  exploreTeams: Team[] = [];
  pendingMembers: TeamMember[] = [];
  private statusPoll?: Subscription;
  lastStatus: string = '';
  showExplore = false;
  joinPosition = 'CM';

  // ── CYCLE DE VIE  ──
  showLinkMatchModal = false;
  teamToLink: Team | null = null;
  selectedMatchId: number | null = null;
  scheduledMatches: any[] = [];
  // ── FILTRES AVANCÉS ──
  searchTerm = '';
  statusFilter: 'all' | 'ACTIVE' | 'IN_MATCH' | 'CLOSED' = 'all';
  selectedSeason: number | 'all' = 'all';
  sortBy: 'name' | 'created' | 'winRate' = 'created';

  // ── STATISTIQUES GLOBALES ──
  totalStats: any[] = [];
  top3Teams: any[] = [];
  overallStats = {
    totalMatches: 0,
    totalWins: 0,
    avgWinRate: 0
  };

  filteredTeams: Team[] = [];

  constructor(
    private teamService: TeamService,
    private memberService: TeamMemberService,
    public auth: AuthService,
    private rankingService: TeamRankingService
  ) {}

  ngOnInit(): void {
    this.loadTeams();
    this.loadUsers();
    this.loadExploreTeams();
    this.startStatusPolling();
  }

  // =========================================================
  //  USERS
  // =========================================================

  loadUsers() {
    this.auth.getAllUsers().subscribe({
      next: (res: User[]) => this.users = res,
      error: (err: any) => console.error('Error loading users:', err)
    });
  }

  // =========================================================
  //  TEAMS —
  // =========================================================

  loadTeams() {
    const userId = this.auth.session?.userId;
    if (!userId) return;
    this.teamService.getMyTeams(userId).subscribe({
      next: (res) => this.teams = res,
      error: (err: any) => console.error(err)
    });
  }

  toggleCreateForm() { this.showForm = !this.showForm; }

  addTeam() {
    if (!this.newTeam.name?.trim()) return;
    this.teamService.create(this.newTeam).subscribe(() => {
      this.loadTeams();
      this.newTeam = { name: '' };
      this.showForm = false;
    });
  }

  startEdit(t: Team) {
    this.editTeamId = t.id!;
    this.newTeam = { ...t };
    this.showForm = true;
  }

  updateTeam() {
    if (!this.editTeamId) return;
    this.teamService.update(this.editTeamId, this.newTeam).subscribe(() => {
      this.loadTeams();
      this.cancelEdit();
    });
  }

  cancelEdit() {
    this.editTeamId = null;
    this.newTeam = { name: '' };
    this.showForm = false;
  }

  deleteTeam(id: number) {
    if (!confirm('Delete team?')) return;
    this.teamService.delete(id).subscribe(() => this.loadTeams());
  }

  // =========================================================
  //  MEMBERS —
  // =========================================================

  selectTeam(team: Team) {
    this.selectedTeam = { ...team };
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
    this.loadPending();
  }

  back() {
    this.selectedTeam = null;
    this.members = [];
    this.rankings = [];
    this.pendingMembers = [];
  }

  loadMembers(teamId: number) {
    this.memberService.getByTeam(teamId).subscribe(res => {
      this.members = res;
      const usedIds = res.map((m: TeamMember) => m.userId);
      this.availableUsers = this.users.filter(u => !usedIds.includes(u.id));
    });
  }

  openAddMember() {
    if (this.members.length >= 7) {
      alert('Team cannot have more than 7 members');
      return;
    }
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
    if (!this.selectedTeam?.id) {
      Swal.fire('Error', 'No team selected', 'error');
      return;
    }
    if (!this.newMember.userId) {
      Swal.fire('Warning', 'Please choose a player', 'warning');
      return;
    }
    if (!this.newMember.position) {
      Swal.fire('Warning', 'Position is required', 'warning');
      return;
    }

    const payload: Partial<TeamMember> = {
      teamId: this.selectedTeam.id,
      userId: this.newMember.userId,
      position: this.newMember.position,
      price: 5,
      isActive: true
    };

    const request = this.isEdit
      ? this.memberService.update(this.editMemberId!, payload)
      : this.memberService.add(payload);

    request.subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: this.isEdit ? 'Member updated' : 'Member added',
          showConfirmButton: false,
          timer: 1500,
          background: '#0f172a',
          color: '#fff'
        });
        this.loadMembers(this.selectedTeam!.id!);
        this.closeModal();
      },
      error: (err: any) => {
        if (err.status === 400 && err.error?.message?.includes('already')) {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Something went wrong',
            confirmButtonColor: '#ef4444'
          });
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Player already assigned ⚠️',
            text: 'This player already plays for another team. Please choose a different player.',
            confirmButtonColor: '#ef4444',
            background: '#0f172a',
            color: '#fff'
          });
        }
      }
    });
  }

  deleteMember(id: number) {
    if (!confirm('Delete member?')) return;
    this.memberService.delete(id).subscribe(() => this.loadMembers(this.selectedTeam!.id!));
  }

  closeModal() {
    this.showModal = false;
    this.isEdit = false;
    this.editMemberId = undefined;
    this.newMember = { userId: undefined, position: '' };
  }

  trackByMember(index: number, m: TeamMember) { return m.id; }

  // =========================================================
  //  RANKINGS —
  // =========================================================

  loadRankings(teamId: number) {
    this.rankingService.getAll().subscribe({
      next: (res: TeamRanking[]) => this.rankings = res.filter(r => r.teamId === teamId),
      error: (err: any) => console.error('Error loading rankings:', err)
    });
  }

  openAddRanking() {
    this.newRanking = {
      teamId: this.selectedTeam?.id || 0,
      season: new Date().getFullYear(),
      points: 0,
      position: 0,
      matchesPlayed: 0,
      wins: 0,
      goalDifference: 0
    };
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
      error: (err: any) => console.error('Error saving ranking:', err)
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

  closeRanking() {
    this.selectedTeam = null;
    this.showRanking = false;
    this.rankings = [];
  }

  trackByRanking(index: number, r: TeamRanking) { return r.id; }

  closeRankingModal() {
    this.showRankingModal = false;
    this.isRankingEdit = false;
    this.editRankingId = undefined;
    this.newRanking = {
      teamId: this.selectedTeam?.id || 0,
      season: new Date().getFullYear(),
      points: 0,
      position: 0,
      matchesPlayed: 0,
      wins: 0,
      goalDifference: 0
    };
  }

  openTeamDetails(team: Team) {
    this.selectedTeamDetails = { ...team };
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
    this.showDetailsModal = true;
  }

  closeDetailsModal() {
    this.selectedTeamDetails = null;
    this.showDetailsModal = false;
    this.members = [];
    this.rankings = [];
  }

  // =========================================================
  //  EXPLORE —
  // =========================================================

  loadExploreTeams() {
    this.teamService.getAll().subscribe(res => {
      const currentUserId = this.auth.session?.userId;
      this.exploreTeams = res.filter((t: Team) => t.captainId !== currentUserId);
    });
  }

  loadPending() {
    if (!this.selectedTeam?.id) return;
    this.memberService.getPending(this.selectedTeam.id).subscribe(res => {
      this.pendingMembers = res;
    });
  }

  toggleExplore() {
    this.showExplore = !this.showExplore;
    if (this.showExplore) {
      this.loadExploreTeams();
    }
  }

  isCaptainOfSelected(): boolean {
    return this.selectedTeam?.captainId === this.auth.session?.userId;
  }

  joinTeam(team: Team) {
    const userId = this.auth.session?.userId;
    if (!userId) return;

    const payload: Partial<TeamMember> = {
      teamId: team.id,
      userId: userId,
      position: this.joinPosition,
      price: 5,
      isActive: false
    };

    this.memberService.requestJoin(payload).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Request sent!',
          text: 'Waiting for captain approval',
          timer: 1500,
          showConfirmButton: false,
          background: '#0f172a',
          color: '#fff'
        });
        this.loadExploreTeams();
      },
      error: (err: any) => {
        Swal.fire({
          icon: 'error',
          title: 'Cannot join',
          text: err.error?.message || 'Error',
          background: '#0f172a',
          color: '#fff'
        });
      }
    });
  }

  acceptMember(id: number) {
    this.memberService.accept(id).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Player accepted!',
          timer: 1200,
          showConfirmButton: false,
          background: '#0f172a',
          color: '#fff'
        });
        this.loadMembers(this.selectedTeam!.id!);
        this.loadPending();
      },
      error: (err: any) => {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.message || 'Cannot accept player',
          background: '#0f172a',
          color: '#fff'
        });
      }
    });
  }

  rejectMember(id: number) {
    this.memberService.reject(id).subscribe({
      next: () => {
        Swal.fire({
          icon: 'info',
          title: 'Request rejected',
          timer: 1200,
          showConfirmButton: false,
          background: '#0f172a',
          color: '#fff'
        });
        this.loadPending();
      },
      error: () => {
        Swal.fire('Error', 'Cannot reject request', 'error');
      }
    });
  }

  startStatusPolling() {
    const userId = this.auth.session?.userId;
    if (!userId) return;

    this.memberService.getMyStatus(userId).subscribe(res => {
      this.lastStatus = res.status;
    });

    this.statusPoll = interval(8000)
      .pipe(switchMap(() => this.memberService.getMyStatus(userId)))
      .subscribe(res => {
        if (res.status === 'ACCEPTED' && this.lastStatus === 'PENDING') {
          this.lastStatus = 'ACCEPTED';
          Swal.fire({
            icon: 'success',
            title: 'Request accepted!',
            text: `The captain accepted your request. Welcome to ${res.teamName}!`,
            background: '#0f172a',
            color: '#fff',
            confirmButtonColor: '#10b981'
          });
          this.loadTeams();
          this.loadExploreTeams();
        } else if (res.status === 'NONE' && this.lastStatus === 'PENDING') {
          this.lastStatus = 'NONE';
          Swal.fire({
            icon: 'error',
            title: 'Request rejected',
            text: 'The captain has rejected your join request.',
            background: '#0f172a',
            color: '#fff',
            confirmButtonColor: '#ef4444'
          });
          this.loadExploreTeams();
        } else {
          this.lastStatus = res.status;
        }
      });
  }

  ngOnDestroy(): void {
    this.statusPoll?.unsubscribe();
  }

  // =========================================================
  //  CYCLE DE VIE —
  // =========================================================

  onStartMatch(team: Team) {
    Swal.fire({
      title: 'Start match?',
      text: `Team "${team.name}" will switch to IN_MATCH mode`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, start',
      cancelButtonText: 'Cancel',
      background: '#0f172a',
      color: '#fff',
      confirmButtonColor: '#f59e0b'
    }).then(result => {
      if (!result.isConfirmed) return;
      this.teamService.startMatch(team.id!).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Match started!',
            timer: 1500,
            showConfirmButton: false,
            background: '#0f172a',
            color: '#fff'
          });
          this.loadTeams();
        },
        error: (err: any) => {
          Swal.fire({
            icon: 'error',
            title: 'Cannot start match',
            text: err.error?.message || 'Unknown error',
            background: '#0f172a',
            color: '#fff',
            confirmButtonColor: '#ef4444'
          });
        }
      });
    });
  }

  onCloseTeam(team: Team) {
    Swal.fire({
      title: 'Close team?',
      text: 'Members will be released and rankings updated.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, close',
      cancelButtonText: 'Cancel',
      background: '#0f172a',
      color: '#fff',
      confirmButtonColor: '#ef4444'
    }).then(result => {
      if (!result.isConfirmed) return;
      this.teamService.closeTeam(team.id!).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Team closed',
            text: 'Members are now free to join another team.',
            timer: 2000,
            showConfirmButton: false,
            background: '#0f172a',
            color: '#fff'
          });
          this.loadTeams();
        },
        error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot close team', 'error')
      });
    });
  }

  openLinkMatch(team: Team) {
    this.teamToLink = team;
    this.selectedMatchId = null;
    this.loadScheduledMatches();
    this.showLinkMatchModal = true;
  }

  loadScheduledMatches() {
    this.teamService.getScheduledMatches().subscribe({
      next: (res: any[]) => this.scheduledMatches = res,
      error: (err: any) => console.error('Error loading matches:', err)
    });
  }

  confirmLinkMatch() {
    if (!this.teamToLink?.id || !this.selectedMatchId) {
      Swal.fire('Warning', 'Please select a match', 'warning');
      return;
    }

    this.teamService.linkMatch(this.teamToLink.id, this.selectedMatchId).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Match linked!',
          timer: 1500,
          showConfirmButton: false,
          background: '#0f172a',
          color: '#fff'
        });
        this.showLinkMatchModal = false;
        this.teamToLink = null;
        this.selectedMatchId = null;
        this.loadTeams();
      },
      error: (err: any) => Swal.fire('Error', err.error?.message || 'Cannot link match', 'error')
    });
  }
}
