import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { API_CONFIG } from './api.config';

export interface Arbitrage {
  id?: number;
  name: string;
  certificationLevel: string;
  experienceYears: number;
  status: string;
  email?: string;
  signed?: boolean;
}

export interface ArbitrageStats {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  junior: number;
  senior: number;
  expert: number;
  avgExperience: number;
  mostExperienced: Arbitrage | null;
}

export interface IAPredictRequest {
  certificationLevel: string;
  experienceYears: number;
  status: string;
}

export interface IAPredictResponse {
  isGoodReferee: boolean;
  score: number;
}

@Injectable({
  providedIn: 'root'
})
export class ArbitrageService {

  private readonly base = `${API_CONFIG.baseUrl}/arbitrage`;
  private readonly flaskUrl = 'http://127.0.0.1:5000';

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

  getStats(): Observable<ArbitrageStats> {
    return this.http.get<ArbitrageStats>(`${this.base}/stats`);
  }

  predictIA(payload: IAPredictRequest): Observable<IAPredictResponse> {
    return this.http.post(`${this.flaskUrl}/predict`, payload).pipe(
      map((res: any) => res as IAPredictResponse)
    );
  }

  getContrat(id: number): Observable<any> {
    return this.http.get(`${this.base}/${id}/contrat`);
  }

  signerContrat(id: number, signature: string): Observable<string> {
    return this.http.post(
      `${this.base}/${id}/sign`,
      { signature },
      { responseType: 'text' }
    );
  }
}