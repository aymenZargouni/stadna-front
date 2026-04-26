import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { Sponsor, SponsorService } from '../../../shared/services/sponsorservice.service';

@Component({
  selector: 'app-sponsor',
  templateUrl: './sponsor.component.html',
  styleUrl: './sponsor.component.css'
})
export class SponsorComponent implements OnInit {
  private readonly sponsorApi = inject(SponsorService);

  sponsors: Sponsor[] = [];
  loading = false;
  error: string | null = null;

  // Form
  showForm = false;
  editMode = false;
  selectedId: number | null = null;

  form: Sponsor = {
    name: '',
    companyName: '',
    contactEmail: '',
    phone: ''
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.sponsorApi
      .getAll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          this.sponsors = [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load sponsors';
          this.error = String(msg);
        }
      });
  }

  openCreate(): void {
    this.editMode = false;
    this.selectedId = null;
    this.form = { name: '', companyName: '', contactEmail: '', phone: '' };
    this.showForm = true;
  }

  openEdit(sponsor: Sponsor): void {
    this.editMode = true;
    this.selectedId = sponsor.id ?? null;
    this.form = { ...sponsor };
    this.showForm = true;
  }

  save(): void {
    if (this.editMode && this.selectedId !== null) {
      this.sponsorApi
        .update(this.selectedId, this.form)
        .subscribe({
          next: () => { this.showForm = false; this.load(); },
          error: (err) => { this.error = err?.error?.message || 'Update failed'; }
        });
    } else {
      this.sponsorApi
        .create(this.form)
        .subscribe({
          next: () => { this.showForm = false; this.load(); },
          error: (err) => { this.error = err?.error?.message || 'Create failed'; }
        });
    }
  }

  delete(id: number): void {
    if (!confirm('Supprimer ce sponsor ?')) return;
    this.sponsorApi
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
}