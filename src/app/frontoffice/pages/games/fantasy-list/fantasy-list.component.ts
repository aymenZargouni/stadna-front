import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';

@Component({
  selector: 'app-fantasy-list',
  templateUrl: './fantasy-list.component.html'
})
export class FantasyListComponent implements OnInit {
  games: any[] = [];
  loading = true;
  error: string | null = null;

  constructor(
    private fantasyGameService: FantasyGameService,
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

  play(id: number): void {
    this.router.navigate(['/games', id, 'play']);
  }

  goBack(): void {
    this.router.navigate(['/games']);
  }
}
