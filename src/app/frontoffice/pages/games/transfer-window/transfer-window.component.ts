import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TeamMemberService, TeamMember } from '../../../../shared/services/team-member.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { FantasyGameService } from '../../../../shared/services/fantasy-game.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { SquadStateService } from '../../../../shared/services/squad-state.service';

export interface TransferPlayer {
  id: number;
  name: string;
  position: string;
  positionGroup: 'GK' | 'DEF' | 'MID' | 'FWD';
  teamName: string;
  rating: number;
  price: number;
  pac: number; sho: number; pas: number;
  dri: number; def: number; phy: number;
}

type FilterType = 'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD';

// Derive position display label + group from DB enum
function mapPosition(pos: string): { label: string; group: 'GK' | 'DEF' | 'MID' | 'FWD' } {
  switch (pos) {
    case 'GK': return { label: 'GK',  group: 'GK'  };
    case 'CB': return { label: 'CB',  group: 'DEF' };
    case 'CM': return { label: 'CM',  group: 'MID' };
    case 'FW': return { label: 'ST',  group: 'FWD' };
    default:   return { label: pos,   group: 'MID' };
  }
}

// Generate position-based default stats (no stats in DB)
function defaultStats(pos: string): { pac: number; sho: number; pas: number; dri: number; def: number; phy: number; rating: number } {
  switch (pos) {
    case 'GK': return { pac: 52, sho: 16, pas: 65, dri: 40, def: 16, phy: 80, rating: 80 };
    case 'CB': return { pac: 72, sho: 48, pas: 66, dri: 62, def: 85, phy: 85, rating: 82 };
    case 'CM': return { pac: 74, sho: 75, pas: 85, dri: 80, def: 65, phy: 74, rating: 83 };
    case 'FW': return { pac: 85, sho: 85, pas: 72, dri: 84, def: 38, phy: 76, rating: 84 };
    default:   return { pac: 70, sho: 70, pas: 70, dri: 70, def: 70, phy: 70, rating: 78 };
  }
}

function toTransferPlayer(tm: TeamMember): TransferPlayer {
  const { label, group } = mapPosition(tm.position);
  const stats = defaultStats(tm.position);
  const name = tm.user?.username ?? `Player #${tm.userId}`;
  const teamName = `Team #${tm.teamId}`;
  return {
    id: tm.id,
    name,
    position: label,
    positionGroup: group,
    teamName,
    price: +Number(tm.price).toFixed(1),
    ...stats
  };
}

@Component({
  selector: 'app-transfer-window',
  templateUrl: './transfer-window.component.html',
  styleUrls: ['./transfer-window.component.css']
})
export class TransferWindowComponent implements OnInit {

  Math = Math;

  // ── Budget (loaded from API) ──────────────────────────────────────────
  budget    = 0;   // fantasyGame.budget
  remaining = 0;   // fantasyTeam.remainingBudget
  get spent(): number { return +(this.budget - this.remaining).toFixed(1); }

  teamName = 'My Team';

  // ── Fantasy team (for budget persistence) ────────────────────────────
  fantasyTeamId: number | null = null;
  totalPoints = 0;

  // ── Loading / error ───────────────────────────────────────────────────
  loading = true;
  loadError = '';

  // ── Squads ────────────────────────────────────────────────────────────
  myPlayers: TransferPlayer[] = [];
  availablePlayers: TransferPlayer[] = [];

  // ── Filter state ──────────────────────────────────────────────────────
  activeFilter: FilterType = 'ALL';
  readonly filters: FilterType[] = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

  // ── Swap modal state ──────────────────────────────────────────────────
  showSwapModal = false;
  playerToBuy: TransferPlayer | null = null;
  swapError   = '';
  swapSuccess = '';
  swapDone    = false;

  // ── Computed ─────────────────────────────────────────────────────────
  get filteredGroups(): { label: string; color: string; group: FilterType; players: TransferPlayer[] }[] {
    const defs = [
      { label: 'Goalkeepers', color: '#fbbf24', group: 'GK'  as FilterType },
      { label: 'Defenders',   color: '#34d399', group: 'DEF' as FilterType },
      { label: 'Midfielders', color: '#60a5fa', group: 'MID' as FilterType },
      { label: 'Forwards',    color: '#f87171', group: 'FWD' as FilterType },
    ];
    return defs
      .filter(d => this.activeFilter === 'ALL' || d.group === this.activeFilter)
      .map(d => ({ ...d, players: this.availablePlayers.filter(p => p.positionGroup === d.group) }))
      .filter(d => d.players.length > 0);
  }

  get myPlayersByGroup(): { label: string; color: string; players: TransferPlayer[] }[] {
    return [
      { label: 'Forwards',    color: '#f87171', players: this.myPlayers.filter(p => p.positionGroup === 'FWD') },
      { label: 'Midfielders', color: '#60a5fa', players: this.myPlayers.filter(p => p.positionGroup === 'MID') },
      { label: 'Defenders',   color: '#34d399', players: this.myPlayers.filter(p => p.positionGroup === 'DEF') },
      { label: 'Goalkeepers', color: '#fbbf24', players: this.myPlayers.filter(p => p.positionGroup === 'GK')  },
    ].filter(g => g.players.length > 0);
  }

  get eligibleMyPlayers(): TransferPlayer[] {
    if (!this.playerToBuy) return [];
    return this.myPlayers.filter(p => p.positionGroup === this.playerToBuy!.positionGroup);
  }

  get squadValue(): number {
    return +this.myPlayers.reduce((sum, p) => sum + p.price, 0).toFixed(1);
  }

  // ── Helpers ──────────────────────────────────────────────────────────
  positionColor(pg: string): string {
    const m: Record<string, string> = { GK: '#fbbf24', DEF: '#34d399', MID: '#60a5fa', FWD: '#f87171' };
    return m[pg] ?? '#a78bfa';
  }

  ratingClass(r: number): string {
    if (r >= 90) return 'rating-gold';
    if (r >= 87) return 'rating-purple';
    return 'rating-blue';
  }

  budgetDiff(buyPrice: number, sellPrice: number): string {
    const d = +(sellPrice - buyPrice).toFixed(1);
    return d >= 0 ? `+£${d}M` : `-£${Math.abs(d)}M`;
  }

  budgetDiffPositive(buyPrice: number, sellPrice: number): boolean {
    return sellPrice >= buyPrice;
  }

  // ── Actions ──────────────────────────────────────────────────────────
  get squadFull(): boolean { return this.myPlayers.length >= 11; }

  onBuy(player: TransferPlayer): void {
    this.playerToBuy   = player;
    this.swapError     = '';
    this.swapDone      = false;

    if (!this.squadFull) {
      // Squad not full yet — sign directly without swap
      this.signDirectly();
    } else {
      // Squad full — must swap out a same-position player
      this.showSwapModal = true;
    }
  }

  private signDirectly(): void {
    const player = this.playerToBuy!;
    this.playerToBuy = null;
    if (player.price > this.remaining) {
      this.swapSuccess = `⚠ Not enough budget for ${player.name} (£${player.price.toFixed(1)}M needed, £${this.remaining.toFixed(1)}M left)`;
      this.swapDone    = false;
      setTimeout(() => { this.swapSuccess = ''; }, 4000);
      return;
    }
    this.myPlayers        = [...this.myPlayers, { ...player }];
    this.availablePlayers = this.availablePlayers.filter(p => p.id !== player.id);
    this.remaining        = +(this.remaining - player.price).toFixed(1);
    this.swapSuccess      = `✓  ${player.name} signed! (${this.myPlayers.length}/11 players)`;
    this.swapDone         = true;
    this.persistSquad();
    setTimeout(() => { this.swapSuccess = ''; this.swapDone = false; }, 4000);
  }

  confirmSwap(myPlayer: TransferPlayer): void {
    if (!this.playerToBuy) return;
    const delta = this.playerToBuy.price - myPlayer.price;
    if (this.remaining - delta < 0) {
      this.swapError = `Insufficient budget — need £${delta.toFixed(1)}M extra but only £${this.remaining.toFixed(1)}M left.`;
      return;
    }
    const idx = this.myPlayers.findIndex(p => p.id === myPlayer.id);
    if (idx !== -1) {
      this.availablePlayers = [
        ...this.availablePlayers.filter(p => p.id !== this.playerToBuy!.id),
        { ...myPlayer }
      ];
      this.myPlayers        = [...this.myPlayers];
      this.myPlayers[idx]   = { ...this.playerToBuy! };
      this.remaining        = +(this.remaining - delta).toFixed(1);
      this.swapSuccess      = `✓  ${this.playerToBuy!.name} signed — ${myPlayer.name} released.`;
      this.swapDone         = true;
      this.persistSquad();
    }
    this.showSwapModal = false;
    this.playerToBuy   = null;
    setTimeout(() => { this.swapSuccess = ''; this.swapDone = false; }, 4000);
  }

  private persistSquad(): void {
    if (!this.fantasyTeamId) return;
    this.squadState.save(this.fantasyTeamId, this.myPlayers);
    this.fantasyTeamService.update(this.fantasyTeamId, {
      teamName:        this.teamName,
      remainingBudget: this.remaining,
      totalPoints:     this.totalPoints,
      squadJson:       JSON.stringify(this.myPlayers)
    }).subscribe();
  }

  closeModal(): void {
    this.showSwapModal = false;
    this.playerToBuy   = null;
    this.swapError     = '';
  }

  goBack(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'play'], { state: { teamName: this.teamName } });
  }

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private teamMemberService: TeamMemberService,
    private fantasyTeamService: FantasyGameTeamService,
    private fantasyGameService: FantasyGameService,
    private auth: AuthService,
    private squadState: SquadStateService
  ) {}

  ngOnInit(): void {
    const gameId = Number(this.route.snapshot.paramMap.get('id'));
    const userId = this.auth.session?.userId;

    forkJoin({
      game:    this.fantasyGameService.getById(gameId),
      teams:   this.fantasyTeamService.getByGame(gameId),
      members: this.teamMemberService.getAll()
    }).subscribe({
      next: ({ game, teams, members }) => {
        this.budget = game.budget ?? 0;

        const myTeam = teams.find((t: any) => t.userId === userId);
        if (myTeam) {
          this.remaining     = myTeam.remainingBudget ?? this.budget;
          this.fantasyTeamId = myTeam.id;
          this.teamName      = myTeam.teamName;
          this.totalPoints   = myTeam.totalPoints ?? 0;
        } else {
          this.remaining = this.budget;
        }

        const allPlayers = members
          .filter((m: any) => m.isActive)
          .map(toTransferPlayer);

        // Load saved squad (empty by default until user buys players)
        this.myPlayers = (this.fantasyTeamId ? this.squadState.load(this.fantasyTeamId) : null) ?? [];

        // Available = everyone NOT already in squad
        const squadIds = new Set(this.myPlayers.map(p => p.id));
        this.availablePlayers = allPlayers.filter(p => !squadIds.has(p.id));

        this.loading = false;
      },
      error: () => {
        this.loadError = 'Failed to load players. Please try again.';
        this.loading = false;
      }
    });
  }
}
