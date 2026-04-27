import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { FantasyCountdownComponent } from '../../../../shared/components/fantasy-countdown/fantasy-countdown.component';

@Component({
  selector: 'app-fantasy-game',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule, ReactiveFormsModule, FantasyCountdownComponent],
  templateUrl: './fantasy-game.component.html',
  styleUrl: './fantasy-game.component.css'
})
export class FantasyGameComponent implements OnInit {
  games: any[] = [];
  loading = false;
  error: string | null = null;
  errorTitle = 'Error';
  showErrorModal = false;
  showEditForm = false;
  editingId: number | null = null;
  showDeleteModal = false;
  deletingId: number | null = null;
  form: FormGroup;
  // Leaderboard
  showLeaderboard = false;
  leaderboardGame: any = null;
  leaderboard: any[] = [];
  leaderboardLoading = false;
  // Notifications
  notifyingId: number | null = null;
  notifiedIds = new Set<number>();

  constructor(
    private fantasyGameService: FantasyGameService,
    private fantasyTeamService: FantasyGameTeamService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      fantasyGameName: ['', Validators.required],
      tournamentId: ['', [Validators.required, Validators.min(1)]],
      budget: ['', [Validators.required, Validators.min(0)]],
      publishDate: [''],
      finishDate: ['']
    });
  }

  ngOnInit(): void {
    this.loadGames();
  }

  loadGames(): void {
    this.loading = true;
    this.fantasyGameService.getAll().subscribe({
      next: (data) => {
        this.games = data;
        this.loading = false;
        this.error = null;
      },
      error: (error) => {
        this.error = error.error?.message || 'Failed to load games. Please try again.';
        this.errorTitle = 'Failed to Load Games';
        this.showErrorModal = true;
        this.loading = false;
        console.error(error);
      }
    });
  }

  openEditForm(game: any): void {
    this.showEditForm = true;
    this.editingId = game.id;
    this.form.patchValue({
      ...game,
      publishDate: game.publishDate ? game.publishDate.slice(0, 16) : '',
      finishDate: game.finishDate ? game.finishDate.slice(0, 16) : ''
    });
  }

  closeEditForm(): void {
    this.showEditForm = false;
    this.editingId = null;
    this.form.reset({ status: 'UPCOMING' });
  }

  onSubmit(): void {
    if (this.form.invalid || !this.editingId) return;

    const { status, ...rest } = this.form.value;
    const formData = rest;

    this.fantasyGameService.update(this.editingId, formData).subscribe({
      next: () => {
        this.loadGames();
        this.closeEditForm();
      },
      error: (error) => {
        this.error = error.error?.message || 'Failed to update game. Please try again.';
        this.errorTitle = 'Update Failed';
        this.showErrorModal = true;
        console.error(error);
      }
    });
  }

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
    this.fantasyGameService.delete(id).subscribe({
      next: () => {
        this.loadGames();
      },
      error: (error) => {
        this.error = error.error?.message || 'Failed to delete game. Please try again.';
        this.errorTitle = 'Delete Failed';
        this.showErrorModal = true;
        console.error(error);
      }
    });
  }

  finishGame(game: any): void {
    this.fantasyGameService.update(game.id, { ...game, status: 'FINISHED' }).subscribe({
      next: () => {
        this.loadGames();
      },
      error: (error) => {
        this.error = error.error?.message || 'Failed to finish game. Please try again.';
        this.errorTitle = 'Update Failed';
        this.showErrorModal = true;
        console.error(error);
      }
    });
  }

  activateGame(game: any): void {
    this.fantasyGameService.update(game.id, { ...game, status: 'ACTIVE' }).subscribe({
      next: () => {
        this.loadGames();
      },
      error: (error) => {
        this.error = error.error?.message || 'Failed to activate game. Please try again.';
        this.errorTitle = 'Activation Failed';
        this.showErrorModal = true;
        console.error(error);
      }
    });
  }

  openLeaderboard(game: any): void {
    this.leaderboardGame = game;
    this.showLeaderboard = true;
    this.leaderboard = [];
    this.leaderboardLoading = true;
    this.fantasyTeamService.getByGame(game.id).subscribe({
      next: (teams) => {
        this.leaderboard = teams.slice().sort((a, b) => (b.totalPoints ?? 0) - (a.totalPoints ?? 0));
        this.leaderboardLoading = false;
      },
      error: () => {
        this.leaderboardLoading = false;
      }
    });
  }

  closeLeaderboard(): void {
    this.showLeaderboard = false;
    this.leaderboardGame = null;
    this.leaderboard = [];
  }

  notifyUsers(game: any): void {
    this.notifyingId = game.id;
    this.fantasyGameService.notifyUsers(game.id).subscribe({
      next: () => {
        this.notifyingId = null;
        this.notifiedIds.add(game.id);
      },
      error: (err) => {
        this.notifyingId = null;
        this.error = err.error?.message || 'Failed to send notifications.';
        this.errorTitle = 'Notification Failed';
        this.showErrorModal = true;
      }
    });
  }

  closeErrorModal(): void {
    this.showErrorModal = false;
    this.error = null;
  }
}
