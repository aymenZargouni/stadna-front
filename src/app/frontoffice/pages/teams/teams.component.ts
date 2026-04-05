import { Component, OnInit } from '@angular/core';
import { Team } from './teams-models/team.model';
import { TeamService } from './team-services/team.service';
import { TeamMemberService } from './team-services/team-member.service';
import { AuthService } from '../../../auth/services/auth.service';
import { TeamMember, User } from './teams-models/team-member.model';
import { TeamRanking } from './teams-models/team-ranking.model';
import { TeamRankingService } from './team-services/team-ranking.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-teams',
  templateUrl: './teams.component.html',
})
export class TeamsComponent implements OnInit {

  teams: Team[] = [];
  users: User[] = [];
  members: TeamMember[] = [];
  selectedTeamDetails: Team | null = null;
  showDetailsModal = false;
  selectedTeam: Team | null = null;

  // Team CRUD
  newTeam: Team = { name: '' };
  editTeamId: number | null = null;
  showForm = false;

  // Member CRUD
  showModal = false;
  isEdit = false;
  newMember: Partial<TeamMember> = { price: 5, userId: undefined, position: '' };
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

  constructor(
    private teamService: TeamService,
    private memberService: TeamMemberService,
    private auth: AuthService,
    private rankingService: TeamRankingService
  ) {}

  ngOnInit(): void {
    this.loadTeams();
    this.loadUsers();
  }

  // -------- USERS --------
  loadUsers() {
    this.auth.getAllUsers().subscribe({
      next: (res: User[]) => this.users = res,
      error: err => console.error('Error loading users:', err)
    });
  }

  // -------- TEAMS --------
  loadTeams() {
    const userId = this.auth.session?.userId;

    if (!userId) return;

    this.teamService.getMyTeams(userId).subscribe({
      next: (res) => this.teams = res,
      error: (err) => console.error(err)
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

  // -------- MEMBERS --------
  selectTeam(team: Team) {
    this.selectedTeam = { ...team };
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
  }

  back() {
    this.selectedTeam = null;
    this.members = [];
    this.rankings = [];
  }

  loadMembers(teamId: number) {
    this.memberService.getByTeam(teamId).subscribe({
      next: res => this.members = res,
      error: err => console.error('Error loading members:', err)
    });
  }

  openAddMember() {
    this.showModal = true;
    this.isEdit = false;
    this.newMember = { price: 5, userId: undefined, position: '' };
  }

  openEditMember(m: TeamMember) {
    this.newMember = { ...m };
    this.editMemberId = m.id;
    this.showModal = true;
    this.isEdit = true;
  }

  saveMember() {
    if (!this.selectedTeam?.id) { alert("No team selected"); return; }
    if (!this.newMember.userId) { alert("Choose user"); return; }
    if (!this.newMember.position) { alert("Position required"); return; }

    const payload: Partial<TeamMember> = {
      teamId: this.selectedTeam.id,
      userId: this.newMember.userId,
      position: this.newMember.position,
      price: this.newMember.price || 5,
      isActive: true
    };

    const request = this.isEdit
      ? this.memberService.update(this.editMemberId!, payload)
      : this.memberService.add(payload);

    request.subscribe({
      next: () => {
        this.loadMembers(this.selectedTeam!.id!);
        this.closeModal();
      },
      error: err => console.error('Error saving member:', err)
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
    this.newMember = { userId: undefined, position: '', price: 5 };
  }

  trackByMember(index: number, m: TeamMember) { return m.id; }

  // -------- RANKINGS --------
  loadRankings(teamId: number) {
    this.rankingService.getAll().subscribe({
      next: res => this.rankings = res.filter(r => r.teamId === teamId),
      error: err => console.error('Error loading rankings:', err)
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
    this.showRankingModal = true;   // <--- IMPORTANT
    this.isRankingEdit = false;      // pour le modal
  }

  openEditRanking(r: TeamRanking) {
    this.newRanking = { ...r };
    this.editRankingId = r.id;
    this.showRankingModal = true;    // <--- IMPORTANT
    this.isRankingEdit = true;       // pour le modal
  }

  saveRanking() {
    if (!this.selectedTeam) return;

    const request = this.editRankingId
      ? this.rankingService.update(this.editRankingId, this.newRanking)
      : this.rankingService.create(this.newRanking);

    request.subscribe({
      next: () => this.loadRankings(this.selectedTeam!.id!),
      error: err => console.error('Error saving ranking:', err)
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
  // Function to open the modal
  openTeamDetails(team: Team) {
    this.selectedTeamDetails = { ...team };
    // Load members and rankings of this team
    this.loadMembers(team.id!);
    this.loadRankings(team.id!);
    this.showDetailsModal = true;
  }

// Function to close modal
  closeDetailsModal() {
    this.selectedTeamDetails = null;
    this.showDetailsModal = false;
    this.members = [];
    this.rankings = [];
  }

}
