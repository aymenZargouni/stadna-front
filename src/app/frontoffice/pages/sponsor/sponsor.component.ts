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
  filteredSponsors: Sponsor[] = [];
  loading = false;
  error: string | null = null;

  // Recherche par id
  searchId: string = '';
  searchResult: Sponsor | null = null;
  searchError: string | null = null;
  searchLoading = false;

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
        next: (list: Sponsor[]) => {
          this.sponsors = [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
          this.filteredSponsors = [...this.sponsors];
        },
        error: (err: any) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load sponsors';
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

    this.sponsorApi
      .getById(Number(this.searchId))
      .pipe(finalize(() => (this.searchLoading = false)))
      .subscribe({
        next: (sponsor: Sponsor) => {
          this.searchResult = sponsor;
          this.filteredSponsors = [sponsor];
        },
        error: (err: any) => {
          if (err?.status === 404) {
            this.searchError = `Aucun sponsor trouvé avec l'ID ${this.searchId}`;
          } else {
            this.searchError = err?.error?.message || 'Erreur lors de la recherche';
          }
          this.filteredSponsors = [];
        }
      });
  }

  resetSearch(): void {
    this.searchId = '';
    this.searchResult = null;
    this.searchError = null;
    this.filteredSponsors = [...this.sponsors];
  }
}