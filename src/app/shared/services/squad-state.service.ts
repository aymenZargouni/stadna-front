import { Injectable } from '@angular/core';
import { TransferPlayer } from '../../frontoffice/pages/games/transfer-window/transfer-window.component';

const STORAGE_KEY = (teamId: number | string) => `squad_${teamId}`;

@Injectable({ providedIn: 'root' })
export class SquadStateService {

  readonly MAX_SQUAD = 11;
  readonly SLOT_LIMITS: Record<string, number> = { GK: 1, DEF: 2, MID: 1, FWD: 3 }; // starters
  readonly TOTAL_STARTERS = 7; // GK+DEF+MID+FWD starters

  save(fantasyTeamId: number, squad: TransferPlayer[]): void {
    localStorage.setItem(STORAGE_KEY(fantasyTeamId), JSON.stringify(squad));
  }

  load(fantasyTeamId: number): TransferPlayer[] | null {
    const raw = localStorage.getItem(STORAGE_KEY(fantasyTeamId));
    return raw ? JSON.parse(raw) : null;
  }

  clear(fantasyTeamId: number): void {
    localStorage.removeItem(STORAGE_KEY(fantasyTeamId));
  }
}
