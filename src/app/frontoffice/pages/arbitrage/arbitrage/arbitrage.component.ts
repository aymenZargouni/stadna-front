import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { Arbitrage, ArbitrageService, ArbitrageStats } from '../../../../shared/services/arbitrageservice.service';

@Component({
  selector: 'app-arbitrage',
  templateUrl: './arbitrage.component.html',
  styleUrls: ['./arbitrage.component.css']
})
export class ArbitrageComponent implements OnInit {

  private readonly arbitrageApi = inject(ArbitrageService);

  arbitrages: Arbitrage[] = [];
  filteredArbitrages: Arbitrage[] = [];

  loading = false;
  error: string | null = null;

  searchId: string = '';
  searchError: string | null = null;
  searchLoading = false;

  // ✅ STATS BACKEND
  stats: ArbitrageStats = {
    total: 0,
    active: 0,
    inactive: 0,
    suspended: 0,
    junior: 0,
    senior: 0,
    expert: 0,
    avgExperience: 0,
    mostExperienced: null
  };

  form: Arbitrage = {
    name: '',
    certificationLevel: '',
    experienceYears: 0,
    status: 'ACTIVE'
  };

  ngOnInit(): void {
    this.load();
  }

  // 🔄 LOAD DATA
  load(): void {
    this.loading = true;
    this.error = null;

    this.arbitrageApi.getAll()
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (list) => {
          this.arbitrages = list;
          this.filteredArbitrages = list;

          this.loadStats(); // 🔥 IMPORTANT
        },
        error: (err) => {
          this.error = err?.error?.message || 'Erreur de chargement';
        }
      });
  }

  // 📊 LOAD STATS FROM BACKEND
  loadStats(): void {
    this.arbitrageApi.getStats().subscribe({
      next: (data) => {
        this.stats = data;
      },
      error: (err) => {
        console.error('Stats error', err);
      }
    });
  }

  // 🔥 STATUS NORMALIZATION
  normalizeStatus(status: string): string {
    return (status || '').toUpperCase().trim();
  }

  // 🏷 LABEL
  statusLabel(status: string): string {
    switch (this.normalizeStatus(status)) {
      case 'ACTIVE': return 'Actif';
      case 'INACTIVE': return 'Inactif';
      case 'SUSPENDED': return 'Suspendu';
      default: return 'Inconnu';
    }
  }

  // 🎨 BADGE
  statusBadgeClass(status: string): string {
    switch (this.normalizeStatus(status)) {
      case 'ACTIVE': return 'bg-emerald-500/20 text-emerald-200';
      case 'INACTIVE': return 'bg-red-500/20 text-red-200';
      case 'SUSPENDED': return 'bg-amber-500/20 text-amber-200';
      default: return 'bg-white/10 text-slate-200';
    }
  }

  // 🔍 SEARCH
  searchById(): void {
    if (!this.searchId || isNaN(Number(this.searchId))) {
      this.searchError = 'ID invalide';
      return;
    }

    this.searchLoading = true;
    this.searchError = null;

    this.arbitrageApi.getById(Number(this.searchId))
      .pipe(finalize(() => this.searchLoading = false))
      .subscribe({
        next: (data) => {
          this.filteredArbitrages = [data];
        },
        error: () => {
          this.searchError = 'Arbitre non trouvé';
          this.filteredArbitrages = [];
        }
      });
  }

  resetSearch(): void {
    this.searchId = '';
    this.searchError = null;
    this.filteredArbitrages = this.arbitrages;
  }
}