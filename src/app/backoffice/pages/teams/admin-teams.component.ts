import { Component, OnInit } from '@angular/core';
import { AdminTeamService, Team } from './admin-team.service';
import { AuthService } from '../../../auth/services/auth.service';
import {AdminTeamMemberService} from './  admin-team-member.service';
import {AdminTeamRankingService} from './admin-team-ranking.service';


@Component({
  selector: 'app-admin-teams',
  templateUrl: './admin-teams.component.html'
})
export class AdminTeamsComponent implements OnInit {

  teams: Team[] = [];
  filteredTeams: Team[] = [];
  users: any[] = [];
  members: any[] = [];
  rankings: any[] = [];

  // Statistiques
  totalStats: any[] = [];
  top3Teams: any[] = [];
  selectedSeason: number | 'all' = 'all';
  overallStats = { totalMatches: 0, totalWins: 0, avgWinRate: 0 };

  // Editing
  editingMember: any = null;
  editingRankingId = 0;
  editingSeason!: number;
  editingPoints!: number;
  editingPosition!: number;
  editingMatchesPlayed!: number;
  editingWins!: number;
  editingGoalDifference!: number;
  selectedTeamId!: number;

  search = '';
  showForm = false;
  showMembers = false;
  showRanking = false;
  isEdit = false;

  // ─────────────────────────────────────────────────────────────────
  //  CORRECTION — newMember.userId doit être number | null (pas any)
  //  et position doit correspondre exactement à l'enum Java
  // ─────────────────────────────────────────────────────────────────
  currentTeam: Team = { name: '', captainId: undefined };
  newMember: { userId: number | null; position: string; isActive: boolean } = {
    userId:   null,
    position: 'CM',
    isActive: true
  };
  newRanking = {
    season: new Date().getFullYear(),
    points: 0, position: 1, matchesPlayed: 0, wins: 0, goalDifference: 0
  };

  // Positions valides (correspond à l'enum Java Position)
  readonly positions = ['GK', 'CB', 'CM', 'FW'];

  constructor(
    private service: AdminTeamService,
    private memberService: AdminTeamMemberService,
    private rankingService: AdminTeamRankingService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadTeams();
    this.loadUsers();
  }

  // =========================================================
  //  TEAMS
  // =========================================================

  loadTeams() {
    this.service.getAll().subscribe(data => {
      this.teams = data;
      this.filteredTeams = data;
      this.loadAllRankings();
    });
  }

  loadUsers() {
    this.authService.getAllUsers().subscribe(data => {
      this.users = data;
    });
  }

  loadAllRankings() {
    this.rankingService.getAll().subscribe(res => {
      this.rankings = res;
      this.calculateTeamStats();
    });
  }

  calculateTeamStats() {
    this.totalStats = this.teams.map(team => {
      let teamRankings = this.rankings.filter(r => r.teamId === team.id);
      if (this.selectedSeason !== 'all') {
        teamRankings = teamRankings.filter(r => r.season === this.selectedSeason);
      }
      const totalMatches  = teamRankings.reduce((s, r) => s + (r.matchesPlayed || 0), 0);
      const totalWins     = teamRankings.reduce((s, r) => s + (r.wins || 0), 0);
      const totalGoalDiff = teamRankings.reduce((s, r) => s + (r.goalDifference || 0), 0);
      const winRate       = totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0;

      return { ...team, totalMatches, totalWins, totalGoalDiff, winRate,
        lossRate: totalMatches > 0 ? 100 - winRate : 0 };
    });

    this.top3Teams = [...this.totalStats]
      .sort((a, b) => b.winRate - a.winRate || b.totalWins - a.totalWins)
      .slice(0, 3);

    this.overallStats.totalMatches = this.totalStats.reduce((s, t) => s + t.totalMatches, 0);
    this.overallStats.totalWins    = this.totalStats.reduce((s, t) => s + t.totalWins, 0);
    this.overallStats.avgWinRate   = this.overallStats.totalMatches > 0
      ? Math.round((this.overallStats.totalWins / this.overallStats.totalMatches) * 100) : 0;
  }

  onSeasonChange() { this.calculateTeamStats(); }

  getTeamStats(teamId: number | undefined) {
    if (!teamId) return { totalMatches: 0, totalWins: 0, winRate: 0, totalGoalDiff: 0, lossRate: 0 };
    return this.totalStats.find(t => t.id === teamId) ||
      { totalMatches: 0, totalWins: 0, winRate: 0, totalGoalDiff: 0, lossRate: 0 };
  }

  openAdd() {
    this.showForm = true; this.isEdit = false;
    this.currentTeam = { name: '', captainId: undefined };
  }

  openEdit(team: Team) {
    this.showForm = true; this.isEdit = true;
    this.currentTeam = { ...team };
  }

  save() {
    if (!this.currentTeam.name || !this.currentTeam.captainId) {
      alert('Fill all fields'); return;
    }
    if (this.isEdit && this.currentTeam.id !== undefined) {
      this.service.update(this.currentTeam.id, this.currentTeam)
        .subscribe(() => { this.loadTeams(); this.showForm = false; });
    } else {
      this.service.create(this.currentTeam)
        .subscribe(() => { this.loadTeams(); this.showForm = false; });
    }
  }

  delete(id: number | undefined) {
    if (!id) return;
    if (confirm('Delete team?')) {
      this.service.delete(id).subscribe(() => this.loadTeams());
    }
  }

  filterTeams() {
    const v = this.search.toLowerCase();
    this.filteredTeams = this.teams.filter(t => t.name.toLowerCase().includes(v));
  }

  // =========================================================
  //  MEMBERS — CORRECTION PRINCIPALE
  // =========================================================

  openMembers(team: any) {
    this.selectedTeamId = team.id;
    this.showMembers = true;
    this.showRanking = false;
    // Reset du formulaire à chaque ouverture
    this.newMember = { userId: null, position: 'CM', isActive: true };
    this.editingMember = null;
    this.memberService.getByTeam(team.id).subscribe(res => this.members = res);
  }

  // ─────────────────────────────────────────────────────────────────
  //  CORRECTION addMember()
  //
  //  AVANT (bugué) :
  //    const payload = { teamId, userId, position, isActive: true }
  //    this.memberService.create(payload) → POST /api/team-members
  //    → 400 car @Valid @RequestBody TeamMember rejette le payload
  //
  //  APRÈS (corrigé) :
  //    this.memberService.create(payload) → POST /api/team-members/admin
  //    → Map<String, Object> sans @Valid, conversion enum faite côté Java
  // ─────────────────────────────────────────────────────────────────
  addMember() {
    if (!this.newMember.userId) {
      alert('Please select a player'); return;
    }
    if (!this.newMember.position) {
      alert('Please select a position'); return;
    }

    const payload = {
      teamId:   this.selectedTeamId,
      userId:   this.newMember.userId,
      position: this.newMember.position,   // "GK" | "CB" | "CM" | "FW"
      isActive: true
    };

    this.memberService.create(payload).subscribe({
      next: () => {
        // Reset et rechargement
        this.newMember = { userId: null, position: 'CM', isActive: true };
        this.openMembers({ id: this.selectedTeamId });
      },
      error: (err: any) => {
        const msg = err?.error?.error || err?.error?.message || 'Error adding member';
        alert(msg);
        console.error('addMember error:', err);
      }
    });
  }

  deleteMember(id: number) {
    this.memberService.delete(id).subscribe(() => {
      this.openMembers({ id: this.selectedTeamId });
    });
  }

  editMember(m: any) {
    this.editingMember = { ...m };
  }

  updateMember() {
    this.memberService.update(this.editingMember.id, this.editingMember)
      .subscribe(() => {
        this.editingMember = null;
        this.openMembers({ id: this.selectedTeamId });
      });
  }

  getUsername(id: number) {
    return this.users.find(u => u.id === id)?.username || 'Unknown';
  }

  // =========================================================
  //  RANKINGS — INCHANGÉ
  // =========================================================

  openRanking(team: any) {
    this.selectedTeamId = team.id;
    this.showRanking = true;
    this.showMembers = false;
    this.rankingService.getAll().subscribe(res => {
      this.rankings = res.filter((r: any) => r.teamId === team.id);
    });
  }

  addRanking() {
    const payload = {
      teamId:       this.selectedTeamId,
      season:       Number(this.newRanking.season),
      points:       Number(this.newRanking.points),
      position:     Number(this.newRanking.position || 1),
      matchesPlayed: Number(this.newRanking.matchesPlayed || 0),
      wins:         Number(this.newRanking.wins || 0),
      goalDifference: Number(this.newRanking.goalDifference || 0)
    };

    this.rankingService.create(payload).subscribe({
      next: () => {
        this.newRanking = { season: new Date().getFullYear() + 1,
          points: 0, position: 1, matchesPlayed: 0, wins: 0, goalDifference: 0 };
        this.openRanking({ id: this.selectedTeamId });
        this.loadAllRankings();
      },
      error: (err: any) => alert(err.error?.message || 'Server error')
    });
  }

  deleteRanking(id: number) {
    this.rankingService.delete(id).subscribe(() => {
      this.openRanking({ id: this.selectedTeamId });
      this.loadAllRankings();
    });
  }

  editRanking(r: any) {
    this.editingRankingId    = r.id;
    this.editingSeason       = r.season;
    this.editingPoints       = r.points;
    this.editingPosition     = r.position;
    this.editingMatchesPlayed = r.matchesPlayed;
    this.editingWins         = r.wins;
    this.editingGoalDifference = r.goalDifference;
  }

  updateRanking() {
    const payload = {
      id: this.editingRankingId, teamId: this.selectedTeamId,
      season: this.editingSeason, points: this.editingPoints,
      position: this.editingPosition, matchesPlayed: this.editingMatchesPlayed,
      wins: this.editingWins, goalDifference: this.editingGoalDifference
    };
    this.rankingService.update(this.editingRankingId, payload).subscribe(() => {
      this.editingRankingId = 0;
      this.openRanking({ id: this.selectedTeamId });
      this.loadAllRankings();
    });
  }
}
