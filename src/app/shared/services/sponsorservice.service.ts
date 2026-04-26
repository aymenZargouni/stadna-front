import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface Sponsor {
  id?: number;
  name: string;
  companyName: string;
  contactEmail: string;
  phone: string;
}

@Injectable({
  providedIn: 'root'
})
export class SponsorService {
  private readonly base = `${API_CONFIG.baseUrl}/sponsors`;

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<Sponsor[]> {
    return this.http.get<Sponsor[]>(this.base);
  }

  getById(id: number): Observable<Sponsor> {
    return this.http.get<Sponsor>(`${this.base}/${id}`);
  }

  create(sponsor: Sponsor): Observable<Sponsor> {
    return this.http.post<Sponsor>(this.base, sponsor);
  }

  update(id: number, sponsor: Sponsor): Observable<Sponsor> {
    return this.http.put<Sponsor>(`${this.base}/${id}`, sponsor);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
  notifySponsor(sponsorId: number, message: string): Observable<string> {
    return this.http.post(
        `http://localhost:8081/api/sponsors/${sponsorId}/notify`,
        { message },
        { responseType: 'text' }
    );
}
predictBudget(payload: {
  companyName: string,
  sector: string,
  capital: number,
  marketSize: string,
  eventType: string
}): Observable<any> {
  return this.http.post('http://localhost:5001/predict-budget', payload);
}
getCompanyInfo(companyName: string): Observable<any> {
  return this.http.get(`http://localhost:5001/company-info/${encodeURIComponent(companyName)}`);
}

searchCompanies(query: string): Observable<any[]> {
  return this.http.get<any[]>(`http://localhost:5001/companies/search?q=${query}`);
}
}