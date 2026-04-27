import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { TradeService } from '../../../../shared/services/trade.service';
import { SkillChallengeService, SkillChallenge, ChallengeAttempt } from '../../../../shared/services/skill-challenge.service';

export interface DonutSlice {
  label: string;
  count: number;
  pct: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

export interface BarEntry {
  label: string;
  value: number;
  pct: number;
  color: string;
  id: number;
}

export interface TeamRow {
  rank: number;
  teamName: string;
  username: string;
  gameId: number;
  gameName: string;
  points: number;
  pointsPct: number;
  budget: number;
  budgetPct: number;
  color: string;
}

@Component({
  selector: 'app-games-track',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './games-track.component.html',
  styleUrls: ['./games-track.component.css']
})
export class GamesTrackComponent implements OnInit {

  // ── State ────────────────────────────────────────────────────────────────
  loading = true;
  error = '';
  lastRefreshed = '';

  // ── Raw data ─────────────────────────────────────────────────────────────
  games: any[] = [];
  teams: any[] = [];
  trades: any[] = [];
  challenges: SkillChallenge[] = [];

  // ── KPI ──────────────────────────────────────────────────────────────────
  kpi = {
    totalGames:     0,
    activeGames:    0,
    upcomingGames:  0,
    finishedGames:  0,
    totalTeams:     0,
    avgTeamsPerGame: 0,
    totalTrades:    0,
    acceptedTrades: 0,
    tradeAcceptRate: 0,
    totalChallenges: 0,
  };

  // ── Charts ────────────────────────────────────────────────────────────────
  readonly C = 2 * Math.PI * 45; // SVG donut circumference (r = 45)
  gameStatusSlices: DonutSlice[] = [];
  tradeStatusSlices: DonutSlice[] = [];
  teamsPerGameBars: BarEntry[] = [];

  // ── Tables ────────────────────────────────────────────────────────────────
  leaderboard: TeamRow[] = [];
  budgetTable: TeamRow[] = [];
  challengeCards: { challenge: SkillChallenge; topAttempts: ChallengeAttempt[]; totalAttempts: number }[] = [];

  // ── Chart legends ────────────────────────────────────────────────────────
  readonly gameStatusColors: Record<string, string> = {
    ACTIVE:   '#22d3ee',
    UPCOMING: '#a78bfa',
    FINISHED: '#6b7280',
    DRAFT:    '#f59e0b',
  };
  readonly tradeStatusColors: Record<string, string> = {
    ACCEPTED:  '#34d399',
    PENDING:   '#fbbf24',
    REJECTED:  '#f87171',
    CANCELLED: '#6b7280',
  };

  readonly rankColors = ['#fbbf24', '#94a3b8', '#b45309', '#60a5fa', '#a78bfa', '#34d399', '#f87171', '#fb923c', '#38bdf8', '#e879f9'];

  constructor(
    private fantasyGameService: FantasyGameService,
    private fantasyTeamService: FantasyGameTeamService,
    private tradeService: TradeService,
    private challengeService: SkillChallengeService,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      games:      this.fantasyGameService.getAll().pipe(catchError(() => of([]))),
      teams:      this.fantasyTeamService.getAll().pipe(catchError(() => of([]))),
      trades:     this.tradeService.getAll().pipe(catchError(() => of([]))),
      challenges: this.challengeService.getAll().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ games, teams, trades, challenges }) => {
        this.games      = games;
        this.teams      = teams;
        this.trades     = trades;
        this.challenges = challenges;
        this.compute();
        this.loading     = false;
        this.lastRefreshed = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      },
      error: () => {
        this.error   = 'Failed to load analytics data. Check backend connection.';
        this.loading = false;
      }
    });
  }

  private compute(): void {
    this.computeKpi();
    this.computeGameStatusDonut();
    this.computeTradeStatusDonut();
    this.computeTeamsPerGameBars();
    this.computeLeaderboard();
    this.computeChallenges();
  }

  private computeKpi(): void {
    const g = this.games;
    const t = this.trades;
    const tm = this.teams;

    this.kpi.totalGames      = g.length;
    this.kpi.activeGames     = g.filter(x => x.status === 'ACTIVE').length;
    this.kpi.upcomingGames   = g.filter(x => x.status === 'UPCOMING').length;
    this.kpi.finishedGames   = g.filter(x => x.status === 'FINISHED').length;
    this.kpi.totalTeams      = tm.length;
    this.kpi.avgTeamsPerGame = g.length > 0 ? +(tm.length / g.length).toFixed(1) : 0;
    this.kpi.totalTrades     = t.length;
    this.kpi.acceptedTrades  = t.filter(x => x.status === 'ACCEPTED').length;
    this.kpi.tradeAcceptRate = t.length > 0 ? Math.round((this.kpi.acceptedTrades / t.length) * 100) : 0;
    this.kpi.totalChallenges = this.challenges.length;
  }

  private buildDonut(
    entries: { label: string; count: number; color: string }[],
    total: number
  ): DonutSlice[] {
    const C = this.C;
    let cumulative = 0;
    return entries.map(e => {
      const pct  = total > 0 ? e.count / total : 0;
      const dash = pct * C;
      const offset = C / 4 - cumulative;
      cumulative += dash;
      return {
        label:       e.label,
        count:       e.count,
        pct:         Math.round(pct * 100),
        color:       e.color,
        dashArray:   `${dash} ${C - dash}`,
        dashOffset:  offset,
      };
    });
  }

  private computeGameStatusDonut(): void {
    const counts: Record<string, number> = {};
    for (const g of this.games) {
      const s = g.status ?? 'UNKNOWN';
      counts[s] = (counts[s] ?? 0) + 1;
    }
    const total = this.games.length;
    const entries = Object.entries(counts).map(([label, count]) => ({
      label,
      count,
      color: this.gameStatusColors[label] ?? '#a78bfa',
    }));
    this.gameStatusSlices = this.buildDonut(entries, total);
  }

  private computeTradeStatusDonut(): void {
    const counts: Record<string, number> = {};
    for (const t of this.trades) {
      const s = t.status ?? 'UNKNOWN';
      counts[s] = (counts[s] ?? 0) + 1;
    }
    const total = this.trades.length;
    const entries = Object.entries(counts).map(([label, count]) => ({
      label,
      count,
      color: this.tradeStatusColors[label] ?? '#94a3b8',
    }));
    this.tradeStatusSlices = this.buildDonut(entries, total);
  }

  private computeTeamsPerGameBars(): void {
    const max = this.games.reduce((m, g) => {
      const cnt = this.teams.filter(t => t.fantasyGameId === g.id).length;
      return Math.max(m, cnt);
    }, 1);

    const palette = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#38bdf8', '#fb923c', '#e879f9'];

    this.teamsPerGameBars = this.games.map((g, i) => {
      const count = this.teams.filter(t => t.fantasyGameId === g.id).length;
      return {
        label: g.fantasyGameName ?? `Game #${g.id}`,
        value: count,
        pct:   max > 0 ? Math.round((count / max) * 100) : 0,
        color: palette[i % palette.length],
        id:    g.id,
      };
    });
  }

  private computeLeaderboard(): void {
    const maxPoints = this.teams.reduce((m, t) => Math.max(m, t.totalPoints ?? 0), 1);
    const maxBudget = this.teams.reduce((m, t) => Math.max(m, t.remainingBudget ?? 0), 1);

    this.leaderboard = [...this.teams]
      .sort((a, b) => (b.totalPoints ?? 0) - (a.totalPoints ?? 0))
      .slice(0, 12)
      .map((t, i) => ({
        rank:       i + 1,
        teamName:   t.teamName ?? '—',
        username:   t.username ?? '—',
        gameId:     t.fantasyGameId ?? 0,
        gameName:   this.games.find(g => g.id === t.fantasyGameId)?.fantasyGameName ?? `Game #${t.fantasyGameId}`,
        points:     t.totalPoints ?? 0,
        pointsPct:  maxPoints > 0 ? Math.round(((t.totalPoints ?? 0) / maxPoints) * 100) : 0,
        budget:     +(t.remainingBudget ?? 0).toFixed(1),
        budgetPct:  maxBudget > 0 ? Math.round(((t.remainingBudget ?? 0) / maxBudget) * 100) : 0,
        color:      this.rankColors[i] ?? '#60a5fa',
      }));

    this.budgetTable = [...this.teams]
      .sort((a, b) => (b.remainingBudget ?? 0) - (a.remainingBudget ?? 0))
      .slice(0, 8)
      .map((t, i) => ({
        rank:       i + 1,
        teamName:   t.teamName ?? '—',
        username:   t.username ?? '—',
        gameId:     t.fantasyGameId ?? 0,
        gameName:   this.games.find(g => g.id === t.fantasyGameId)?.fantasyGameName ?? `Game #${t.fantasyGameId}`,
        points:     t.totalPoints ?? 0,
        pointsPct:  maxPoints > 0 ? Math.round(((t.totalPoints ?? 0) / maxPoints) * 100) : 0,
        budget:     +(t.remainingBudget ?? 0).toFixed(1),
        budgetPct:  maxBudget > 0 ? Math.round(((t.remainingBudget ?? 0) / maxBudget) * 100) : 0,
        color:      this.rankColors[i] ?? '#60a5fa',
      }));
  }

  private computeChallenges(): void {
    // Build challenge cards from local data only (no per-challenge API call to avoid request flood)
    this.challengeCards = this.challenges.map(ch => ({
      challenge:     ch,
      topAttempts:   [],
      totalAttempts: 0,
    }));
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  gameTypeLabel(type: string): string {
    const m: Record<string, string> = {
      PENALTY_SHOOTING: 'Penalty Shootout',
      DRIBBLE_CHALLENGE: 'Dribble Challenge',
      PASSING_ACCURACY: 'Passing Accuracy',
      FREE_KICK: 'Free Kick',
      HEADING: 'Heading',
    };
    return m[type] ?? type ?? 'Challenge';
  }

  gameTypeIcon(type: string): string {
    const m: Record<string, string> = {
      PENALTY_SHOOTING:  '🥅',
      DRIBBLE_CHALLENGE: '⚽',
      PASSING_ACCURACY:  '🎯',
      FREE_KICK:         '🦵',
      HEADING:           '🏆',
    };
    return m[type] ?? '🎮';
  }

  statusBadgeClass(status: string): string {
    const m: Record<string, string> = {
      ACTIVE:   'badge-active',
      UPCOMING: 'badge-upcoming',
      FINISHED: 'badge-finished',
      DRAFT:    'badge-draft',
    };
    return m[status] ?? 'badge-draft';
  }

  countTrades(status: string): number {
    return this.trades.filter(t => t.status === status).length;
  }

  teamsForGame(gameId: number): number {
    return this.teams.filter(t => t.fantasyGameId === gameId).length;
  }

  tradesForGame(gameId: number): number {
    return this.trades.filter(t => t.fantasyGameId === gameId).length;
  }

  acceptedForGame(gameId: number): number {
    return this.trades.filter(t => t.fantasyGameId === gameId && t.status === 'ACCEPTED').length;
  }

  trackBy(_: number, item: any): any { return item; }
}
