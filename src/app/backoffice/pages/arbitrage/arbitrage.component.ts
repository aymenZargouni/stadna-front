import { Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { finalize } from 'rxjs';
import {
  Arbitrage,
  ArbitrageService,
  ArbitrageStats,
  IAPredictRequest,
  IAPredictResponse
} from '../../../shared/services/arbitrageservice.service';

@Component({
  selector: 'app-arbitrage',
  templateUrl: './arbitrage.component.html',
  styleUrls: ['./arbitrage.component.css']
})
export class ArbitrageComponent implements OnInit {

  @ViewChild('signatureCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private readonly arbitrageApi = inject(ArbitrageService);

  arbitrages: Arbitrage[] = [];
  filteredArbitrages: Arbitrage[] = [];

  loading = false;
  error: string | null = null;

  searchId: string = '';
  searchError: string | null = null;
  searchLoading = false;

  stats: ArbitrageStats = {
    total: 0, active: 0, inactive: 0, suspended: 0,
    junior: 0, senior: 0, expert: 0,
    avgExperience: 0, mostExperienced: null
  };

  form: Arbitrage = { name: '', certificationLevel: '', experienceYears: 0, status: 'ACTIVE' };

  showIAForm = false;
  iaPredicting = false;
  iaResult: IAPredictResponse | null = null;
  iaError: string | null = null;
  iaForm: IAPredictRequest = { certificationLevel: '', experienceYears: 0, status: 'ACTIVE' };

  // Signature
  drawing = false;
  success = false;
  showSignatureForm = false;
  arbitreId: number | null = null;
  selectedArbitre: Arbitrage | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    this.arbitrageApi.getAll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list: Arbitrage[]) => {
          this.arbitrages = list;
          this.filteredArbitrages = list;
          this.loadStats();
        },
        error: (err: any) => { this.error = err?.error?.message || 'Erreur de chargement'; }
      });
  }

  loadStats(): void {
    this.arbitrageApi.getStats().subscribe({
      next: (data: ArbitrageStats) => { this.stats = data; },
      error: (err: any) => { console.error('Stats error', err); }
    });
  }

  normalizeStatus(status: string): string { return (status || '').toUpperCase().trim(); }

  statusLabel(status: string): string {
    switch (this.normalizeStatus(status)) {
      case 'ACTIVE':    return 'Actif';
      case 'INACTIVE':  return 'Inactif';
      case 'SUSPENDED': return 'Suspendu';
      default:          return 'Inconnu';
    }
  }

  statusBadgeClass(status: string): string {
    switch (this.normalizeStatus(status)) {
      case 'ACTIVE':    return 'bg-emerald-500/20 text-emerald-200';
      case 'INACTIVE':  return 'bg-red-500/20 text-red-200';
      case 'SUSPENDED': return 'bg-amber-500/20 text-amber-200';
      default:          return 'bg-white/10 text-slate-200';
    }
  }

  searchById(): void {
    if (!this.searchId || isNaN(Number(this.searchId))) { this.searchError = 'ID invalide'; return; }
    this.searchLoading = true;
    this.searchError = null;
    this.arbitrageApi.getById(Number(this.searchId))
      .pipe(finalize(() => (this.searchLoading = false)))
      .subscribe({
        next: (data: Arbitrage) => { this.filteredArbitrages = [data]; },
        error: () => { this.searchError = 'Arbitre non trouve'; this.filteredArbitrages = []; }
      });
  }

  resetSearch(): void {
    this.searchId = '';
    this.searchError = null;
    this.filteredArbitrages = this.arbitrages;
  }

  openIAForm(): void {
    this.showIAForm = true;
    this.iaResult = null;
    this.iaError = null;
    this.iaForm = { certificationLevel: '', experienceYears: 0, status: 'ACTIVE' };
  }

  closeIAForm(): void {
    this.showIAForm = false;
    this.iaResult = null;
    this.iaError = null;
  }

  predictIA(): void {
    if (!this.iaForm.certificationLevel) {
      this.iaError = 'Veuillez choisir un niveau de certification.';
      return;
    }
    if (this.iaForm.experienceYears < 0 || this.iaForm.experienceYears > 60) {
      this.iaError = 'Experience invalide (0-60 ans).';
      return;
    }
    this.iaPredicting = true;
    this.iaError = null;
    this.iaResult = null;

    this.arbitrageApi.predictIA(this.iaForm)
      .pipe(finalize(() => (this.iaPredicting = false)))
      .subscribe({
        next: (res: IAPredictResponse) => { this.iaResult = res; },
        error: () => { this.iaError = 'Erreur de connexion avec le modele IA.'; }
      });
  }

  // ── Signature ──────────────────────────────────────
  ouvrirSignature(arbitre: Arbitrage): void {
    this.selectedArbitre = arbitre;
    this.arbitreId = arbitre.id!;
    this.showSignatureForm = true;
    this.success = false;
    this.error = null;
    setTimeout(() => this.clearSignature(), 100);
  }

  fermerSignature(): void {
    this.showSignatureForm = false;
    this.selectedArbitre = null;
    this.arbitreId = null;
  }

  get canvas(): HTMLCanvasElement {
    return this.canvasRef.nativeElement;
  }

  get ctx(): CanvasRenderingContext2D {
    return this.canvas.getContext('2d')!;
  }

  startDraw(e: MouseEvent): void {
    this.drawing = true;
    this.ctx.beginPath();
    this.ctx.moveTo(e.offsetX, e.offsetY);
  }

  draw(e: MouseEvent): void {
    if (!this.drawing) return;
    this.ctx.lineTo(e.offsetX, e.offsetY);
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  startDrawTouch(e: TouchEvent): void {
    e.preventDefault();
    this.drawing = true;
    const rect = this.canvas.getBoundingClientRect();
    const touch = e.touches[0];
    this.ctx.beginPath();
    this.ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  drawTouch(e: TouchEvent): void {
    e.preventDefault();
    if (!this.drawing) return;
    const rect = this.canvas.getBoundingClientRect();
    const touch = e.touches[0];
    this.ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  stopDraw(): void {
    this.drawing = false;
  }

  clearSignature(): void {
    if (this.canvasRef?.nativeElement) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  submitSignature(): void {
    const signature = this.canvas.toDataURL('image/png');
    this.arbitrageApi.signerContrat(this.arbitreId!, signature).subscribe({
      next: () => {
        this.success = true;
        this.showSignatureForm = false;
        this.load();
      },
      error: (err) => { this.error = 'Erreur : ' + err.message; }
    });
  }
  // Variables modifier
showModifierForm = false;
selectedId: number | null = null;

ouvrirModifier(a: Arbitrage): void {
  this.selectedId = a.id!;
  this.form = { ...a };
  this.showModifierForm = true;
}

fermerModifier(): void {
  this.showModifierForm = false;
}

sauvegarderModification(): void {
  if (!this.selectedId) return;
  this.arbitrageApi.update(this.selectedId, this.form).subscribe({
    next: () => { this.fermerModifier(); this.load(); },
    error: (err) => { this.error = err?.error?.message || 'Erreur modification'; }
  });
}

supprimer(id: number): void {
  if (!confirm('Supprimer cet arbitre ?')) return;
  this.arbitrageApi.delete(id).subscribe({
    next: () => this.load(),
    error: (err) => { this.error = err?.error?.message || 'Erreur suppression'; }
  });
}
}