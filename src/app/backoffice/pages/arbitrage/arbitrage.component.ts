import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { Arbitrage, ArbitrageService } from '../../../shared/services/arbitrageservice.service';

@Component({
  selector: 'app-arbitrage',
  templateUrl: './arbitrage.component.html',
  styleUrl: './arbitrage.component.css'
})
export class ArbitrageComponent implements OnInit {
  private readonly arbitrageApi = inject(ArbitrageService);

  arbitrages: Arbitrage[] = [];
  loading = false;
  error: string | null = null;

  // Form
  showForm = false;
  editMode = false;
  selectedId: number | null = null;

  form: Arbitrage = {
    name: '',
    certificationLevel: '',
    experienceYears: 0,
    status: 'ACTIVE'
  };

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
        next: (list) => {
          this.arbitrages = [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load arbitrages';
          this.error = String(msg);
        }
      });
  }

  openCreate(): void {
    this.editMode = false;
    this.selectedId = null;
    this.form = { name: '', certificationLevel: '', experienceYears: 0, status: 'ACTIVE' };
    this.showForm = true;
  }

  openEdit(arbitrage: Arbitrage): void {
    this.editMode = true;
    this.selectedId = arbitrage.id ?? null;
    this.form = { ...arbitrage };
    this.showForm = true;
  }

  save(): void {
    if (this.editMode && this.selectedId !== null) {
      this.arbitrageApi
        .update(this.selectedId, this.form)
        .subscribe({
          next: () => { this.showForm = false; this.load(); },
          error: (err) => { this.error = err?.error?.message || 'Update failed'; }
        });
    } else {
      this.arbitrageApi
        .create(this.form)
        .subscribe({
          next: () => { this.showForm = false; this.load(); },
          error: (err) => { this.error = err?.error?.message || 'Create failed'; }
        });
    }
  }

  delete(id: number): void {
    if (!confirm('Supprimer cet arbitre ?')) return;
    this.arbitrageApi
      .delete(id)
      .subscribe({
        next: () => this.load(),
        error: (err) => { this.error = err?.error?.message || 'Delete failed'; }
      });
  }

  cancel(): void {
    this.showForm = false;
    this.error = null;
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'ACTIVE':   return 'Actif';
      case 'INACTIVE': return 'Inactif';
      case 'SUSPENDED': return 'Suspendu';
      default: return status;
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