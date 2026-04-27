import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../auth/services/auth.service';
import { FantasyGameTeamService } from '../../../../shared/services/fantasy-game-team.service';
import { SquadStateService } from '../../../../shared/services/squad-state.service';
import { TransferPlayer } from '../transfer-window/transfer-window.component';

export interface FifaCard {
  id: number;
  name: string;
  lastName: string;
  position: string;
  club: string;
  clubShort: string;
  rating: number;
  pac: number; sho: number; pas: number;
  dri: number; def: number; phy: number;
}

export type SlotLocation = 'forward' | 'cm' | 'defender' | 'gk' | 'sub';

export interface DragInfo {
  player: FifaCard;
  location: SlotLocation;
  index: number;
}

@Component({
  selector: 'app-squad-builder',
  templateUrl: './squad-builder.component.html',
  styleUrls: ['./squad-builder.component.css']
})
export class SquadBuilderComponent implements OnInit {

  forwards:  FifaCard[] = [];
  cm:        FifaCard   = this.emptyCard(0, 'CM');
  defenders: FifaCard[] = [];
  gk:        FifaCard   = this.emptyCard(0, 'GK');
  subs:      FifaCard[] = [];

  // ---- Team name (from router state) ----
  teamName = 'My Team';

  // ---- Drag state ----
  dragSource: DragInfo | null = null;
  dragOverKey: string | null = null;

  showPlayerList = false;

  // ---- Selected card (shown in left showcase) ----
  selectedCard: FifaCard = this.emptyCard(0, 'GK');

  onCardClick(p: FifaCard, _loc: SlotLocation, _idx: number): void {
    this.selectedCard = p;
  }

  isSelected(p: FifaCard): boolean {
    return this.selectedCard?.id === p.id;
  }

  // ---- Captain — always exactly 1 from starters ----
  captainId: number = 0;

  isCaptain(p: FifaCard): boolean {
    return this.captainId === p.id;
  }

  // ---- Right-click context menu ----
  contextMenu: { x: number; y: number; player: FifaCard; loc: SlotLocation } | null = null;

  onCardRightClick(event: MouseEvent, p: FifaCard, loc: SlotLocation): void {
    event.preventDefault();
    event.stopPropagation();
    if (loc === 'sub') return; // subs cannot be captain
    this.contextMenu = { x: event.clientX, y: event.clientY, player: p, loc };
  }

  setCaptainFromMenu(): void {
    if (this.contextMenu) {
      this.captainId = this.contextMenu.player.id;
    }
    this.closeContextMenu();
  }

  closeContextMenu(): void {
    this.contextMenu = null;
  }

  // ---- Chip buttons (logic to be implemented) ----
  activeChip: string | null = null;

  toggleChip(chip: string): void {
    this.activeChip = this.activeChip === chip ? null : chip;
  }

  // ---- Drag helpers ----
  slotKey(location: SlotLocation, index: number): string {
    return `${location}-${index}`;
  }

  isDragging(location: SlotLocation, index: number): boolean {
    return !!this.dragSource && this.dragSource.location === location && this.dragSource.index === index;
  }

  isDragOver(location: SlotLocation, index: number): boolean {
    return this.dragOverKey === this.slotKey(location, index);
  }

  onDragStart(event: DragEvent, info: DragInfo): void {
    this.dragSource = info;
    event.dataTransfer?.setData('text/plain', this.slotKey(info.location, info.index));
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  onDragOver(event: DragEvent, location: SlotLocation, index: number): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    this.dragOverKey = this.slotKey(location, index);
  }

  onDragLeave(): void {
    this.dragOverKey = null;
  }

  swappingKeys: Set<string> = new Set();

  isSwapping(location: SlotLocation, index: number): boolean {
    return this.swappingKeys.has(this.slotKey(location, index));
  }

  onDrop(event: DragEvent, target: DragInfo): void {
    event.preventDefault();
    this.dragOverKey = null;
    if (!this.dragSource) return;
    if (this.dragSource.location === target.location && this.dragSource.index === target.index) {
      this.dragSource = null;
      return;
    }
    const srcKey = this.slotKey(this.dragSource.location, this.dragSource.index);
    const tgtKey = this.slotKey(target.location, target.index);
    this.swappingKeys.add(srcKey);
    this.swappingKeys.add(tgtKey);

    const srcPlayer = this.getPlayer(this.dragSource);
    const tgtPlayer = this.getPlayer(target);
    this.setPlayer(this.dragSource, tgtPlayer);
    this.setPlayer(target, srcPlayer);
    this.dragSource = null;

    setTimeout(() => {
      this.swappingKeys.delete(srcKey);
      this.swappingKeys.delete(tgtKey);
    }, 500);
  }

  onDragEnd(): void {
    this.dragSource = null;
    this.dragOverKey = null;
  }

  private getPlayer(info: DragInfo): FifaCard {
    if (info.location === 'forward')  return this.forwards[info.index];
    if (info.location === 'cm')       return this.cm;
    if (info.location === 'defender') return this.defenders[info.index];
    if (info.location === 'gk')       return this.gk;
    return this.subs[info.index];
  }

  private setPlayer(info: DragInfo, player: FifaCard): void {
    if (info.location === 'forward')       this.forwards[info.index] = player;
    else if (info.location === 'cm')       this.cm = player;
    else if (info.location === 'defender') this.defenders[info.index] = player;
    else if (info.location === 'gk')       this.gk = player;
    else                                    this.subs[info.index] = player;
  }

  // ---- Player list ----
  get playersByPosition(): { label: string; color: string; players: FifaCard[] }[] {
    return [
      { label: 'Forwards',    color: '#f87171', players: this.forwards },
      { label: 'Midfielder',  color: '#60a5fa', players: [this.cm] },
      { label: 'Defenders',   color: '#34d399', players: this.defenders },
      { label: 'Goalkeeper',  color: '#fbbf24', players: [this.gk] },
      { label: 'Substitutes', color: '#a78bfa', players: this.subs },
    ];
  }

  initials(name: string): string {
    return name.split(' ').filter(w => w.length > 1).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService,
    private fantasyTeamService: FantasyGameTeamService,
    private squadState: SquadStateService
  ) {
    const state = (window.history.state as any);
    if (state?.teamName) this.teamName = state.teamName;
  }

  ngOnInit(): void {
    const gameId = Number(this.route.snapshot.paramMap.get('id'));
    const userId = this.auth.session?.userId;

    this.fantasyTeamService.getByGame(gameId).subscribe({
      next: (teams: any[]) => {
        const myTeam = teams.find((t: any) => t.userId === userId);
        if (!myTeam) return;

        if (myTeam.teamName) this.teamName = myTeam.teamName;

        const squad = this.squadState.load(myTeam.id) ?? [];
        this.mapSquadToSlots(squad);
      }
    });
  }

  private emptyCard(id: number, position: string): FifaCard {
    return { id, name: '—', lastName: '—', position, club: '—', clubShort: '—', rating: 0, pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 };
  }

  private toFifaCard(p: TransferPlayer): FifaCard {
    const parts = p.name.split(' ');
    return {
      id:        p.id,
      name:      p.name,
      lastName:  parts[parts.length - 1],
      position:  p.position,
      club:      p.teamName,
      clubShort: p.teamName.replace('Team #', 'T'),
      rating:    p.rating,
      pac: p.pac, sho: p.sho, pas: p.pas,
      dri: p.dri, def: p.def, phy: p.phy
    };
  }

  private mapSquadToSlots(squad: TransferPlayer[]): void {
    const byGroup = (g: string) => squad.filter(p => p.positionGroup === g).map(p => this.toFifaCard(p));

    const fwds = byGroup('FWD');
    const mids = byGroup('MID');
    const defs = byGroup('DEF');
    const gks  = byGroup('GK');

    // Starters: 1 GK, 2 DEF, 1 MID (CM), 3 FWD = 7
    this.gk        = gks[0]  ?? this.emptyCard(-1, 'GK');
    this.defenders = [
      defs[0] ?? this.emptyCard(-2, 'CB'),
      defs[1] ?? this.emptyCard(-3, 'CB')
    ];
    this.cm        = mids[0] ?? this.emptyCard(-4, 'CM');
    this.forwards  = [
      fwds[0] ?? this.emptyCard(-5, 'ST'),
      fwds[1] ?? this.emptyCard(-6, 'ST'),
      fwds[2] ?? this.emptyCard(-7, 'ST')
    ];

    // Subs bench: remaining players + empty placeholders up to 4
    const extraPlayers = [
      ...gks.slice(1), ...defs.slice(2), ...mids.slice(1), ...fwds.slice(3)
    ];
    this.subs = Array.from({ length: 4 }, (_, i) =>
      extraPlayers[i] ?? this.emptyCard(-(10 + i), '—')
    );

    const firstReal = this.forwards.find(p => p.id > 0) ?? this.gk;
    if (firstReal.id > 0) this.selectedCard = firstReal;
  }

  goBack(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'play'], {
      state: { teamName: this.teamName }
    });
  }
}
