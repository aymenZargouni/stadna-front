import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';

@Component({
  selector: 'app-fantasy-team',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule, ReactiveFormsModule],
  templateUrl: './fantasy-team.component.html',
  styleUrl: './fantasy-team.component.css'
})
export class FantasyTeamComponent implements OnInit {
  teams: any[] = [];
  games: any[] = [];
  loading = false;
  error: string | null = null;
  errorTitle = 'Error';
  showErrorModal = false;

  // Add modal
  showAddModal = false;
  addForm: FormGroup;

  // Edit modal
  showEditModal = false;
  editingId: number | null = null;
  editForm: FormGroup;

  // Delete modal
  showDeleteModal = false;
  deletingId: number | null = null;

  constructor(
    private fantasyTeamService: FantasyGameTeamService,
    private fantasyGameService: FantasyGameService,
    private fb: FormBuilder
  ) {
    this.addForm = this.fb.group({
      fantasyGameId: ['', [Validators.required, Validators.min(1)]],
      userId: ['', [Validators.required, Validators.min(1)]],
      teamName: ['', Validators.required]
    });

    this.editForm = this.fb.group({
      teamName: ['', Validators.required],
      remainingBudget: ['', [Validators.required, Validators.min(0)]],
      totalPoints: ['', [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.loadTeams();
    this.loadGames();
  }

  loadTeams(): void {
    this.loading = true;
    this.fantasyTeamService.getAll().subscribe({
      next: (data) => {
        this.teams = data;
        this.loading = false;
        this.error = null;
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to load teams. Please try again.';
        this.errorTitle = 'Failed to Load Teams';
        this.showErrorModal = true;
        this.loading = false;
      }
    });
  }

  loadGames(): void {
    this.fantasyGameService.getAll().subscribe({
      next: (data) => { this.games = data; },
      error: () => {}
    });
  }

  gameNameById(id: number): string {
    const game = this.games.find(g => g.id === id);
    return game ? (game.fantasyGameName || `Game #${id}`) : `Game #${id}`;
  }

  // ---- Add ----
  openAddModal(): void {
    this.addForm.reset();
    this.showAddModal = true;
  }

  closeAddModal(): void {
    this.showAddModal = false;
  }

  confirmAdd(): void {
    if (this.addForm.invalid) return;
    const { fantasyGameId, userId, teamName } = this.addForm.value;
    this.fantasyTeamService.join(fantasyGameId, userId, teamName).subscribe({
      next: () => {
        this.showAddModal = false;
        this.loadTeams();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to add team. Please try again.';
        this.errorTitle = 'Add Failed';
        this.showErrorModal = true;
      }
    });
  }

  // ---- Edit ----
  openEditModal(team: any): void {
    this.editingId = team.id;
    this.editForm.patchValue({
      teamName: team.teamName,
      remainingBudget: team.remainingBudget,
      totalPoints: team.totalPoints
    });
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.editingId = null;
  }

  confirmEdit(): void {
    if (this.editForm.invalid || !this.editingId) return;
    this.fantasyTeamService.update(this.editingId, this.editForm.value).subscribe({
      next: () => {
        this.showEditModal = false;
        this.editingId = null;
        this.loadTeams();
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to update team. Please try again.';
        this.errorTitle = 'Update Failed';
        this.showErrorModal = true;
      }
    });
  }

  // ---- Delete ----
  openDeleteModal(id: number): void {
    this.deletingId = id;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.deletingId = null;
    this.showDeleteModal = false;
  }

  confirmDelete(): void {
    if (!this.deletingId) return;
    const id = this.deletingId;
    this.closeDeleteModal();
    this.fantasyTeamService.delete(id).subscribe({
      next: () => { this.loadTeams(); },
      error: (err) => {
        this.error = err.error?.message || 'Failed to delete team. Please try again.';
        this.errorTitle = 'Delete Failed';
        this.showErrorModal = true;
      }
    });
  }

  closeErrorModal(): void {
    this.showErrorModal = false;
    this.error = null;
  }
}
