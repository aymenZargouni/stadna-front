import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface Arbitrage {
  id?: number;
  name: string;
  certificationLevel: string;
  experienceYears: number;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class ArbitrageService {
  private readonly base = `${API_CONFIG.baseUrl}/arbitrage`;

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<Arbitrage[]> {
    return this.http.get<Arbitrage[]>(this.base);
  }

  getById(id: number): Observable<Arbitrage> {
    return this.http.get<Arbitrage>(`${this.base}/${id}`);
  }

  create(arbitrage: Arbitrage): Observable<Arbitrage> {
    return this.http.post<Arbitrage>(this.base, arbitrage);
  }

  update(id: number, arbitrage: Arbitrage): Observable<Arbitrage> {
    return this.http.put<Arbitrage>(`${this.base}/${id}`, arbitrage);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}