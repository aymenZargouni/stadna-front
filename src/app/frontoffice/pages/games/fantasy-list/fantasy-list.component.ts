import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { AuthService } from '../../../../auth/services/auth.service';

@Component({
  selector: 'app-fantasy-list',
  templateUrl: './fantasy-list.component.html'
})
export class FantasyListComponent implements OnInit {
  games: any[] = [];
  loading = true;
  error: string | null = null;

  // Team name modal state
  showModal = false;
  selectedGameId: number | null = null;
  teamNameInput = '';
  teamNameError = '';
  joiningLoading = false;

  constructor(
    private fantasyGameService: FantasyGameService,
    private fantasyTeamService: FantasyGameTeamService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.fantasyGameService.getAll().subscribe({
      next: (data) => {
        this.games = data.filter((g: any) => g.status === 'ACTIVE');
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load games. Please try again.';
        this.loading = false;
      }
    });
  }

  play(game: any): void {
    const userId = this.auth.session?.userId;
    if (!userId) return;

    // Check if user already has a team in this game
    this.fantasyTeamService.getAll().subscribe({
      next: (teams: any[]) => {
        const existing = teams.find(
          (t: any) => t.fantasyGameId === game.id && t.userId === userId
        );
        if (existing) {
          // Already joined — go straight to play with existing team name
          this.router.navigate(['/games', game.id, 'play'], {
            state: { teamName: existing.teamName }
          });
        } else {
          // First time — show modal to create team
          this.selectedGameId = game.id;
          this.teamNameInput = '';
          this.teamNameError = '';
          this.showModal = true;
        }
      },
      error: () => {
        // On error, fall back to showing the modal
        this.selectedGameId = game.id;
        this.teamNameInput = '';
        this.teamNameError = '';
        this.showModal = true;
      }
    });
  }

  confirmTeamName(): void {
    const name = this.teamNameInput.trim();
    if (!name) {
      this.teamNameError = 'Please enter a team name.';
      return;
    }
    if (name.length < 3) {
      this.teamNameError = 'Team name must be at least 3 characters.';
      return;
    }

    const userId = this.auth.session?.userId;
    if (!userId || !this.selectedGameId) return;

    this.joiningLoading = true;
    this.fantasyTeamService.join(this.selectedGameId, userId, name).subscribe({
      next: () => {
        this.joiningLoading = false;
        this.showModal = false;
        this.router.navigate(['/games', this.selectedGameId, 'play'], {
          state: { teamName: name }
        });
      },
      error: (err: any) => {
        this.joiningLoading = false;
        this.teamNameError = err.error?.message || 'Could not join. Please try again.';
      }
    });
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedGameId = null;
  }

  goBack(): void {
    this.router.navigate(['/games']);
  }
}
