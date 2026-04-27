import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../auth/services/auth.service';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';

@Component({
  selector: 'app-game-play',
  templateUrl: './game-play.component.html'
})
export class GamePlayComponent implements OnInit {

  // --- User info (dynamic from auth session) ---
  userId = 0;
  user = {
    name: '',
    teamName: 'My Team',
    avatar: ''
  };

  game = {
    id: 1,
    tournamentName: '',
    budget: 100.0,
    budgetSpent: 0,
    gameweekCurrent: 11,
    gameweekNext: 12,
    deadlineDate: 'Friday, 5 Apr 2025',
    deadlineTime: '11:30',
    hoursLeft: 38
  };

  myFantasyTeamId: number | null = null;
  myFantasyTeamPoints = 0;

  lastGameweek = {
    number: 11,
    yourScore: 0,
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

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService,
    private fantasyGameService: FantasyGameService,
    private fantasyTeamService: FantasyGameTeamService
  ) {}

  ngOnInit(): void {
    const session = this.auth.session;
    if (session) {
      this.userId = session.userId;
      this.user.name = session.username;
      this.user.avatar = session.username
        .split(/[\s_\-]+/)
        .filter((w: string) => w.length > 0)
        .map((w: string) => w[0].toUpperCase())
        .join('')
        .slice(0, 2);
    }

    // Team name may come from router state (set when navigating from fantasy-list)
    const teamName = (window.history.state as any)?.teamName;
    if (teamName) {
      this.user.teamName = teamName;
    }

    const gameId = Number(this.route.snapshot.paramMap.get('id'));
    this.game.id = gameId;

    // Load fantasy game + user team together so budget maths is correct
    this.fantasyGameService.getById(gameId).subscribe({
      next: (fg: any) => {
        this.game.tournamentName = fg.fantasyGameName || `Fantasy Game #${gameId}`;
        this.game.budget = fg.budget ?? 100;

        if (session) {
          this.fantasyTeamService.getAll().subscribe({
            next: (teams: any[]) => {
              const myTeam = teams.find(
                (t: any) => t.fantasyGameId === gameId && t.userId === session.userId
              );
              if (myTeam) {
                this.user.teamName    = myTeam.teamName;
                this.game.budgetSpent = this.game.budget - (myTeam.remainingBudget ?? 0);
                this.lastGameweek.yourScore = myTeam.totalPoints ?? 0;
                this.myFantasyTeamId   = myTeam.id;
                this.myFantasyTeamPoints = myTeam.totalPoints ?? 0;
              }
            },
            error: () => {}
          });
        }
      },
      error: () => {}
    });
  }

  get budgetRemaining(): number {
    return this.game.budget - this.game.budgetSpent;
  }

  get budgetPct(): number {
    return (this.game.budgetSpent / this.game.budget) * 100;
  }

  get deadlineProgress(): number {
    return Math.max(0, Math.min(100, (this.game.hoursLeft / 168) * 100));
  }

  get scoreVsAvgDiff(): number {
    return this.lastGameweek.yourScore - this.leaderboard.averageScore;
  }

  goToSquadBuilder(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'squad'], {
      state: { teamName: this.user.teamName }
    });
  }

  goToTransfers(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'transfers'], {
      state: {
        teamName:        this.user.teamName,
        budget:          this.game.budget,
        spent:           this.game.budgetSpent,
        fantasyTeamId:   this.myFantasyTeamId,
        totalPoints:     this.myFantasyTeamPoints
      }
    });
  }

  goToTrades(): void {
    this.router.navigate(['/games', this.game.id, 'trades']);
  }

  goBack(): void {
    this.router.navigate(['/games']);
  }
}
