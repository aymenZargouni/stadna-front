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
// Budget IA
  showBudgetForm = false;
  budgetPredicting = false;
  budgetResult: any = null;
  budgetError: string | null = null;
  budgetForm = {
    companyName: '',
    sector: 'banque',
    capital: 0,
    marketSize: 'medium',
    eventType: 'MATCH'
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

  messages: { [id: number]: string } = {};

notifySponsor(sponsorId: number) {
    this.sponsorApi.notifySponsor(sponsorId, this.messages[sponsorId] || '').subscribe({
        next: () => alert('SMS envoye avec succes !'),
        error: (err) => alert('Erreur : ' + err.message)
    });
}
toggleBudgetForm(): void {
    this.showBudgetForm = !this.showBudgetForm;
    this.budgetResult = null;
    this.budgetError = null;
  }

  predictBudget(): void {
    if (!this.budgetForm.companyName || this.budgetForm.capital <= 0) {
      this.budgetError = 'Veuillez remplir tous les champs correctement';
      return;
    }
    this.budgetPredicting = true;
    this.budgetError = null;
    this.budgetResult = null;

    this.sponsorApi.predictBudget(this.budgetForm)
      .pipe(finalize(() => this.budgetPredicting = false))
      .subscribe({
        next: (res) => { this.budgetResult = res; },
        error: () => { this.budgetError = 'Erreur connexion Flask. Verifiez que Flask tourne sur port 5001'; }
      });
  }
  // Autocomplete
companySuggestions: any[] = [];
showSuggestions = false;

onCompanyNameChange(): void {
  const name = this.budgetForm.companyName;
  if (name.length < 2) {
    this.companySuggestions = [];
    this.showSuggestions = false;
    return;
  }

  this.sponsorApi.searchCompanies(name).subscribe({
    next: (results) => {
      this.companySuggestions = results;
      this.showSuggestions = results.length > 0;
    },
    error: () => { this.companySuggestions = []; }
  });
}

selectCompany(company: any): void {
  this.budgetForm.companyName = company.company_name;
  this.budgetForm.capital     = company.capital;
  this.budgetForm.marketSize  = company.market_size;
  this.budgetForm.sector      = company.sector;
  this.showSuggestions = false;
}

}