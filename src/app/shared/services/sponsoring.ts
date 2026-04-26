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

  
}