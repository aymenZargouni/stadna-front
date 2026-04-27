import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../auth/services/auth.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { SquadStateService } from '../../../../shared/services/squad-state.service';
import { TradeService, TradeOffer } from '../../../../shared/services/trade.service';
import { TransferPlayer } from '../transfer-window/transfer-window.component';

type Tab = 'browse' | 'incoming' | 'outgoing';

interface TeamEntry {
  id: number;
  teamName: string;
  username: string;
  userId: number;
  squad: TransferPlayer[];
  squadSynced: boolean; // whether squadJson exists in the backend
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  dismissing: boolean;
}

@Component({
  selector: 'app-trade-window',
  templateUrl: './trade-window.component.html',
  styleUrls: ['./trade-window.component.css']
})
export class TradeWindowComponent implements OnInit, OnDestroy {

  gameId = 0;
  myTeam: TeamEntry | null = null;
  otherTeams: TeamEntry[] = [];

  activeTab: Tab = 'browse';
  loading = true;
  loadError = '';

  // Offer creation
  selectedTeam: TeamEntry | null = null;
  mySelectedPlayer: TransferPlayer | null = null;
  theirSelectedPlayer: TransferPlayer | null = null;
  offering = false;

  // Incoming / Outgoing
  incomingOffers: TradeOffer[] = [];
  outgoingOffers: TradeOffer[] = [];
  respondingId: number | null = null;
  cancellingId: number | null = null;

  // Toast notifications
  toasts: Toast[] = [];
  private toastSeq = 0;

  // Polling
  private pollTimer: any = null;
  private prevIncomingCount = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private fantasyTeamService: FantasyGameTeamService,
    private squadState: SquadStateService,
    private tradeService: TradeService
  ) {}

  ngOnInit(): void {
    this.gameId = Number(this.route.snapshot.paramMap.get('id'));
    const session = this.auth.session;
    if (!session) { this.loadError = 'Not authenticated.'; this.loading = false; return; }

    this.fantasyTeamService.getByGame(this.gameId).subscribe({
      next: (teams: any[]) => {
        const me = teams.find(t => t.userId === session.userId);
        if (!me) { this.loadError = 'You have not joined this game.'; this.loading = false; return; }

        const loadSquad = (team: any): TransferPlayer[] => {
          if (team.squadJson) {
            try { return JSON.parse(team.squadJson); } catch { /* fall through */ }
          }
          return this.squadState.load(team.id) ?? [];
        };

        this.myTeam = {
          id: me.id, teamName: me.teamName,
          username: me.username, userId: me.userId,
          squad: loadSquad(me),
          squadSynced: !!me.squadJson
        };

        // Auto-sync my squad to backend if not already synced
        if (!me.squadJson && this.myTeam.squad.length > 0) {
          this.syncMySquad(me);
        }

        this.otherTeams = teams
          .filter(t => t.userId !== session.userId)
          .map(t => ({
            id: t.id, teamName: t.teamName,
            username: t.username, userId: t.userId,
            squad: loadSquad(t),
            squadSynced: !!t.squadJson
          }));

        this.refreshOffers();
        this.loading = false;

        // Poll for new incoming offers every 12 seconds
        this.pollTimer = setInterval(() => this.pollOffers(), 12000);
      },
      error: () => { this.loadError = 'Failed to load teams.'; this.loading = false; }
    });
  }

  ngOnDestroy(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  // ── Squad sync ────────────────────────────────────────────────────────

  private syncMySquad(me: any): void {
    if (!this.myTeam) return;
    this.fantasyTeamService.update(this.myTeam.id, {
      teamName:        this.myTeam.teamName,
      remainingBudget: me.remainingBudget,
      totalPoints:     me.totalPoints,
      squadJson:       JSON.stringify(this.myTeam.squad)
    }).subscribe({
      next: () => {
        this.myTeam!.squadSynced = true;
        this.showToast('Squad synced to server — trades are now enabled.', 'info');
      },
      error: () => {}
    });
  }

  // ── Tabs ──────────────────────────────────────────────────────────────

  setTab(tab: Tab): void {
    this.activeTab = tab;
    if (tab === 'incoming' || tab === 'outgoing') this.refreshOffers();
    if (tab === 'browse') { this.selectedTeam = null; this.clearSelection(); }
  }

  // ── Browse: select team ───────────────────────────────────────────────

  selectTeam(team: TeamEntry): void {
    this.selectedTeam = team;
    this.mySelectedPlayer = null;
    this.theirSelectedPlayer = null;
  }

  selectMyPlayer(p: TransferPlayer): void {
    this.mySelectedPlayer = this.mySelectedPlayer?.id === p.id ? null : p;
  }

  selectTheirPlayer(p: TransferPlayer): void {
    this.theirSelectedPlayer = this.theirSelectedPlayer?.id === p.id ? null : p;
  }

  clearSelection(): void {
    this.mySelectedPlayer = null;
    this.theirSelectedPlayer = null;
  }

  get priceDiff(): number {
    if (!this.mySelectedPlayer || !this.theirSelectedPlayer) return 0;
    return +(this.theirSelectedPlayer.price - this.mySelectedPlayer.price).toFixed(1);
  }

  get canOffer(): boolean {
    return !!this.mySelectedPlayer && !!this.theirSelectedPlayer && !this.offering;
  }

  sendOffer(): void {
    if (!this.canOffer || !this.myTeam || !this.selectedTeam) return;
    this.offering = true;

    const offer: TradeOffer = {
      fantasyGameId:           this.gameId,
      senderTeamId:            this.myTeam.id,
      receiverTeamId:          this.selectedTeam.id,
      offeredPlayerId:         this.mySelectedPlayer!.id,
      offeredPlayerName:       this.mySelectedPlayer!.name,
      offeredPlayerPosition:   this.mySelectedPlayer!.position,
      offeredPlayerPrice:      this.mySelectedPlayer!.price,
      requestedPlayerId:       this.theirSelectedPlayer!.id,
      requestedPlayerName:     this.theirSelectedPlayer!.name,
      requestedPlayerPosition: this.theirSelectedPlayer!.position,
      requestedPlayerPrice:    this.theirSelectedPlayer!.price
    };

    this.tradeService.createOffer(offer).subscribe({
      next: () => {
        this.offering = false;
        this.mySelectedPlayer = null;
        this.theirSelectedPlayer = null;
        this.refreshOffers();
        this.showToast(
          `Trade offer sent to ${this.selectedTeam!.teamName}!`,
          'success'
        );
      },
      error: (err) => {
        this.offering = false;
        this.showToast(err?.error?.message ?? 'Failed to send offer.', 'error');
      }
    });
  }

  // ── Incoming / Outgoing ───────────────────────────────────────────────

  refreshOffers(): void {
    if (!this.myTeam) return;
    forkJoin({
      incoming: this.tradeService.getIncoming(this.myTeam.id),
      outgoing: this.tradeService.getOutgoing(this.myTeam.id)
    }).subscribe({
      next: ({ incoming, outgoing }) => {
        this.incomingOffers = incoming;
        this.outgoingOffers = outgoing;
        this.prevIncomingCount = incoming.length;
      },
      error: () => {}
    });
  }

  private pollOffers(): void {
    if (!this.myTeam) return;
    this.tradeService.getIncoming(this.myTeam.id).subscribe({
      next: (offers) => {
        const newCount = offers.length;
        if (this.prevIncomingCount > 0 && newCount > this.prevIncomingCount) {
          const diff = newCount - this.prevIncomingCount;
          this.showToast(
            `You have ${diff} new trade offer${diff > 1 ? 's' : ''}!`,
            'info'
          );
        }
        this.prevIncomingCount = newCount;
        this.incomingOffers = offers;
      },
      error: () => {}
    });
  }

  get pendingIncomingCount(): number {
    return this.incomingOffers.filter(o => o.status === 'PENDING').length;
  }

  acceptOffer(offer: TradeOffer): void {
    this.respondingId = offer.id!;
    this.tradeService.acceptOffer(offer.id!).subscribe({
      next: () => {
        this.respondingId = null;
        this.refreshOffers();
        this.reloadMySquad();
        this.showToast(
          `Trade accepted! ${offer.requestedPlayerName} is now in your squad.`,
          'success'
        );
      },
      error: (err) => {
        this.respondingId = null;
        const msg = err?.error?.message ?? 'Accept failed.';
        this.showToast(msg, 'error');
      }
    });
  }

  rejectOffer(offer: TradeOffer): void {
    this.respondingId = offer.id!;
    this.tradeService.rejectOffer(offer.id!).subscribe({
      next: () => {
        this.respondingId = null;
        this.refreshOffers();
        this.showToast('Trade offer rejected.', 'warning');
      },
      error: () => { this.respondingId = null; }
    });
  }

  cancelOffer(offer: TradeOffer): void {
    this.cancellingId = offer.id!;
    this.tradeService.cancelOffer(offer.id!).subscribe({
      next: () => {
        this.cancellingId = null;
        this.refreshOffers();
        this.showToast('Trade offer cancelled.', 'warning');
      },
      error: () => { this.cancellingId = null; }
    });
  }

  private reloadMySquad(): void {
    if (!this.myTeam) return;
    this.fantasyTeamService.getByGame(this.gameId).subscribe({
      next: (teams: any[]) => {
        const me = teams.find(t => t.id === this.myTeam!.id);
        if (me?.squadJson) {
          try {
            this.myTeam!.squad = JSON.parse(me.squadJson);
            this.squadState.save(this.myTeam!.id, this.myTeam!.squad);
          } catch { /* keep old */ }
        }
      },
      error: () => {}
    });
  }

  // ── Toast system ──────────────────────────────────────────────────────

  showToast(message: string, type: Toast['type']): void {
    const id = ++this.toastSeq;
    this.toasts.push({ id, message, type, dismissing: false });
    setTimeout(() => this.startDismiss(id), 4500);
  }

  startDismiss(id: number): void {
    const t = this.toasts.find(x => x.id === id);
    if (t) {
      t.dismissing = true;
      setTimeout(() => { this.toasts = this.toasts.filter(x => x.id !== id); }, 400);
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  positionColor(pos: string): string {
    const m: Record<string, string> = { GK: '#fbbf24', DEF: '#34d399', MID: '#60a5fa', FWD: '#f87171', CB: '#34d399', CM: '#60a5fa', FW: '#f87171' };
    return m[pos] ?? '#a78bfa';
  }

  statusClass(status: string): string {
    const m: Record<string, string> = { PENDING: 'status-pending', ACCEPTED: 'status-accepted', REJECTED: 'status-rejected', CANCELLED: 'status-cancelled' };
    return m[status] ?? '';
  }

  formatDate(d: string | undefined): string {
    if (!d) return '';
    return new Date(d).toLocaleDateString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  goBack(): void {
    this.router.navigate(['/games', this.gameId, 'play']);
  }
}
