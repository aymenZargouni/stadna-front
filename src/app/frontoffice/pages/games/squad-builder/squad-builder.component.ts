import { Component } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';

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
export class SquadBuilderComponent {

  forwards: FifaCard[] = [
    { id: 1, name: 'Erling Haaland',  lastName: 'Haaland',   position: 'ST', club: 'Man City',     clubShort: 'MCI', rating: 91, pac: 89, sho: 95, pas: 65, dri: 80, def: 45, phy: 88 },
    { id: 2, name: 'Kylian Mbappé',   lastName: 'Mbappé',    position: 'ST', club: 'Real Madrid',  clubShort: 'RMA', rating: 91, pac: 97, sho: 89, pas: 80, dri: 92, def: 36, phy: 78 },
    { id: 3, name: 'Mohamed Salah',   lastName: 'Salah',     position: 'RW', club: 'Liverpool',    clubShort: 'LIV', rating: 90, pac: 91, sho: 88, pas: 78, dri: 90, def: 45, phy: 75 }
  ];

  cm: FifaCard = { id: 4, name: 'Kevin De Bruyne', lastName: 'De Bruyne', position: 'CM', club: 'Man City', clubShort: 'MCI', rating: 91, pac: 76, sho: 86, pas: 94, dri: 88, def: 64, phy: 78 };

  defenders: FifaCard[] = [
    { id: 5, name: 'Virgil van Dijk', lastName: 'Van Dijk', position: 'CB', club: 'Liverpool', clubShort: 'LIV', rating: 89, pac: 76, sho: 60, pas: 70, dri: 68, def: 91, phy: 88 },
    { id: 6, name: 'Rúben Dias',      lastName: 'Dias',     position: 'CB', club: 'Man City',  clubShort: 'MCI', rating: 88, pac: 72, sho: 52, pas: 65, dri: 60, def: 89, phy: 86 }
  ];

  gk: FifaCard = { id: 7, name: 'Alisson Becker', lastName: 'Alisson', position: 'GK', club: 'Liverpool', clubShort: 'LIV', rating: 89, pac: 50, sho: 18, pas: 78, dri: 42, def: 14, phy: 82 };

  subs: FifaCard[] = [
    { id: 8,  name: 'Manuel Neuer',       lastName: 'Neuer',    position: 'GK', club: 'Bayern Munich', clubShort: 'BAY', rating: 89, pac: 56, sho: 15, pas: 69, dri: 38, def: 11, phy: 80 },
    { id: 9,  name: 'Trent A.-Arnold',    lastName: 'T. Arnold',position: 'RB', club: 'Liverpool',     clubShort: 'LIV', rating: 87, pac: 81, sho: 72, pas: 91, dri: 80, def: 76, phy: 68 },
    { id: 10, name: 'Pedri',              lastName: 'Pedri',    position: 'CM', club: 'Barcelona',     clubShort: 'BAR', rating: 88, pac: 78, sho: 75, pas: 89, dri: 90, def: 60, phy: 68 },
    { id: 11, name: 'Vinicius Jr.',       lastName: 'Vinicius', position: 'LW', club: 'Real Madrid',   clubShort: 'RMA', rating: 90, pac: 95, sho: 84, pas: 75, dri: 93, def: 28, phy: 72 }
  ];

  // ---- Drag state ----
  dragSource: DragInfo | null = null;
  dragOverKey: string | null = null;

  showPlayerList = false;

  // ---- Selected card (shown in left showcase) ----
  selectedCard: FifaCard = this.gk;

  onCardClick(p: FifaCard, _loc: SlotLocation, _idx: number): void {
    this.selectedCard = p;
  }

  isSelected(p: FifaCard): boolean {
    return this.selectedCard?.id === p.id;
  }

  // ---- Captain ----
  captainId: number | null = null;

  setCaptain(p: FifaCard, loc: SlotLocation, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (loc === 'sub') return; // only starters can be captain
    this.captainId = this.captainId === p.id ? null : p.id;
  }

  isCaptain(p: FifaCard): boolean {
    return this.captainId === p.id;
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

  onDrop(event: DragEvent, target: DragInfo): void {
    event.preventDefault();
    this.dragOverKey = null;
    if (!this.dragSource) return;
    if (this.dragSource.location === target.location && this.dragSource.index === target.index) {
      this.dragSource = null;
      return;
    }
    const srcPlayer = this.getPlayer(this.dragSource);
    const tgtPlayer = this.getPlayer(target);
    this.setPlayer(this.dragSource, tgtPlayer);
    this.setPlayer(target, srcPlayer);
    this.dragSource = null;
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

  constructor(private router: Router, private route: ActivatedRoute) {}

  goBack(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.router.navigate(['/games', id, 'play']);
  }
}
