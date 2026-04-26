import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { Arbitrage, ArbitrageService } from '../../../../shared/services/arbitrageservice.service'

@Component({
  selector: 'app-arbitrage',
  templateUrl: './arbitrage.component.html',
  styleUrl: './arbitrage.component.css'
})
export class ArbitrageComponent implements OnInit {
  private readonly arbitrageApi = inject(ArbitrageService);

  arbitrages: Arbitrage[] = [];
  filteredArbitrages: Arbitrage[] = [];
  loading = false;
  error: string | null = null;

  // Recherche par id
  searchId: string = '';
  searchResult: Arbitrage | null = null;
  searchError: string | null = null;
  searchLoading = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.arbitrageApi
      .getAll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list: Arbitrage[]) => {
          this.arbitrages = [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
          this.filteredArbitrages = [...this.arbitrages];
        },
        error: (err: any) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load arbitrages';
          this.error = String(msg);
        }
      });
  }

  searchById(): void {
    if (!this.searchId || isNaN(Number(this.searchId))) {
      this.searchError = 'Veuillez entrer un ID valide';
      this.searchResult = null;
      return;
    }

    this.searchLoading = true;
    this.searchError = null;
    this.searchResult = null;

    this.arbitrageApi
      .getById(Number(this.searchId))
      .pipe(finalize(() => (this.searchLoading = false)))
      .subscribe({
        next: (arbitrage: Arbitrage) => {
          this.searchResult = arbitrage;
          this.filteredArbitrages = [arbitrage];
        },
        error: (err: any) => {
          if (err?.status === 404) {
            this.searchError = `Aucun arbitre trouvé avec l'ID ${this.searchId}`;
          } else {
            this.searchError = err?.error?.message || 'Erreur lors de la recherche';
          }
          this.filteredArbitrages = [];
        }
      });
  }

  resetSearch(): void {
    this.searchId = '';
    this.searchResult = null;
    this.searchError = null;
    this.filteredArbitrages = [...this.arbitrages];
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'ACTIVE':    return 'Actif';
      case 'INACTIVE':  return 'Inactif';
      case 'SUSPENDED': return 'Suspendu';
      default:          return status;
    }
  }

  statusBadgeClass(status: string): string {
    switch (status) {
      case 'ACTIVE':    return 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/25';
      case 'INACTIVE':  return 'bg-red-500/20 text-red-200 ring-red-400/25';
      case 'SUSPENDED': return 'bg-amber-500/20 text-amber-200 ring-amber-400/25';
      default:          return 'bg-white/10 text-slate-200 ring-white/10';
    }
  }
}