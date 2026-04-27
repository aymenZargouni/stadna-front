import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VarProService } from '../../../shared/services/var-pro.service';
import { VarAnalysis, VERDICT_COLORS, VERDICT_ICONS } from '../../../shared/models/var-analysis.model';

@Component({
  selector: 'app-var-pro-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './var-pro-admin.component.html'
})
export class VarProAdminComponent implements OnInit {
  analyses: VarAnalysis[] = [];
  stats: Record<string, number> = {};
  loading = true;
  errorMessage = '';
  verdictColors = VERDICT_COLORS;
  verdictIcons = VERDICT_ICONS;

  // Filters
  filterStatus = 'all';
  filterVerdict = 'all';
  searchQuery = '';

  // Delete modal
  showDeleteModal = false;
  deletingId: number | null = null;

  constructor(
    private varProService: VarProService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading = true;
    this.varProService.getAllAnalyses().subscribe({
      next: (data) => {
        this.analyses = data;
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Failed to load analyses. Ensure backend is running.';
        this.loading = false;
      }
    });

    this.varProService.getAdminStats().subscribe({
      next: (s) => {
        this.stats = s;
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  get filteredAnalyses(): VarAnalysis[] {
    return this.analyses.filter(a => {
      const statusOk = this.filterStatus === 'all' || a.status === this.filterStatus;
      const verdictOk = this.filterVerdict === 'all' || a.verdict === this.filterVerdict;
      const searchOk = !this.searchQuery ||
        a.jobId.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (a.verdict ?? '').toLowerCase().includes(this.searchQuery.toLowerCase());
      return statusOk && verdictOk && searchOk;
    });
  }

  confirmDelete(id: number): void {
    this.deletingId = id;
    this.showDeleteModal = true;
  }

  doDelete(): void {
    if (!this.deletingId) return;
    this.varProService.deleteAnalysis(this.deletingId).subscribe({
      next: () => {
        this.analyses = this.analyses.filter(a => a.id !== this.deletingId);
        this.showDeleteModal = false;
        this.deletingId = null;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Failed to delete analysis.';
        this.showDeleteModal = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'completed': return 'bg-green-900 text-green-300 border border-green-700';
      case 'running': return 'bg-blue-900 text-blue-300 border border-blue-700';
      case 'failed': return 'bg-red-900 text-red-300 border border-red-700';
      default: return 'bg-gray-800 text-gray-400 border border-gray-600';
    }
  }

  formatDate(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  getStatIcon(key: string): string {
    const icons: Record<string, string> = {
      totalAnalyses: '📊',
      completedAnalyses: '✅',
      failedAnalyses: '❌',
      runningAnalyses: '⚙️',
      offsideVerdicts: '🚩',
      onsideVerdicts: '✅',
      goalVerdicts: '⚽',
      foulVerdicts: '🟨'
    };
    return icons[key] ?? '📈';
  }

  getStatLabel(key: string): string {
    const labels: Record<string, string> = {
      totalAnalyses: 'Total Analyses',
      completedAnalyses: 'Completed',
      failedAnalyses: 'Failed',
      runningAnalyses: 'Running',
      offsideVerdicts: 'Offside',
      onsideVerdicts: 'Onside',
      goalVerdicts: 'Goals',
      foulVerdicts: 'Fouls'
    };
    return labels[key] ?? key;
  }
}
