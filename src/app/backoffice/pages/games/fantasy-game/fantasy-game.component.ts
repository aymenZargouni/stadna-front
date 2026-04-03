import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';

@Component({
  selector: 'app-fantasy-game',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule, ReactiveFormsModule],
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
  statuses = ['UPCOMING', 'ACTIVE', 'FINISHED'];

  constructor(
    private fantasyGameService: FantasyGameService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      tournamentId: ['', [Validators.required, Validators.min(1)]],
      budget: ['', [Validators.required, Validators.min(0)]],
      status: ['UPCOMING', Validators.required]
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
    this.form.patchValue(game);
  }

  closeEditForm(): void {
    this.showEditForm = false;
    this.editingId = null;
    this.form.reset({ status: 'UPCOMING' });
  }

  onSubmit(): void {
    if (this.form.invalid || !this.editingId) return;

    const formData = this.form.value;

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

  closeErrorModal(): void {
    this.showErrorModal = false;
    this.error = null;
  }
}
