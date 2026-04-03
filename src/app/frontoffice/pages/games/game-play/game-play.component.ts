import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-game-play',
  templateUrl: './game-play.component.html'
})
export class GamePlayComponent {

  // --- Static data (replace with API calls later) ---

  user = {
    name: 'Mohamed Amine',
    teamName: 'Desert Eagles FC',
    avatar: 'MA'
  };

  game = {
    id: 1,
    tournamentName: 'Champions League 2024/25',
    budget: 100.0,
    budgetSpent: 83.5,
    gameweekCurrent: 11,
    gameweekNext: 12,
    deadlineDate: 'Friday, 5 Apr 2025',
    deadlineTime: '11:30',
    hoursLeft: 38
  };

  lastGameweek = {
    number: 11,
    yourScore: 78,
    yourRank: 3,
    totalPlayers: 24
  };

  leaderboard = {
    topScore: 124,
    topScorer: 'Sami Trabelsi',
    topScorerTeam: 'Atlas Warriors',
    averageScore: 58,
    yourAverage: 65,
    yourAllTimeRank: 2
  };

  get budgetRemaining(): number {
    return this.game.budget - this.game.budgetSpent;
  }

  get budgetPct(): number {
    return (this.game.budgetSpent / this.game.budget) * 100;
  }

  get deadlineProgress(): number {
    // hours left out of a 7-day gameweek window
    return Math.max(0, Math.min(100, (this.game.hoursLeft / 168) * 100));
  }

  get scoreVsAvgDiff(): number {
    return this.lastGameweek.yourScore - this.leaderboard.averageScore;
  }

  constructor(private router: Router, private route: ActivatedRoute) {}

  goToSquadBuilder(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'squad']);
  }

  goToTransfers(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'transfers']);
  }

  goBack(): void {
    this.router.navigate(['/games']);
  }
}
