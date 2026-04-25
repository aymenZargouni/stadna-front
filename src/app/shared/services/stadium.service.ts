import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Stadium, CreateStadiumRequest } from '../models/stadium.model';
import { API_CONFIG } from './api.config';

@Injectable({
  providedIn: 'root'
})
export class StadiumService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/stadiums`;

  constructor(private http: HttpClient) {}

  createStadium(stadium: CreateStadiumRequest): Observable<Stadium> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    return this.http.post<Stadium>(this.apiUrl, stadium, { headers });
  }

  getAllStadiums(): Observable<Stadium[]> {
    return this.http.get<Stadium[]>(this.apiUrl);
  }

  getAllStadiumsWithInactive(): Observable<Stadium[]> {
    return this.http.get<Stadium[]>(`${this.apiUrl}/all`);
  }

  getStadiumById(id: number): Observable<Stadium> {
    return this.http.get<Stadium>(`${this.apiUrl}/${id}`);
  }

  getStadiumByIdWithInactive(id: number): Observable<Stadium> {
    return this.http.get<Stadium[]>(`${this.apiUrl}/all`).pipe(
      map((stadiums: Stadium[]) => stadiums.find((s: Stadium) => s.id === id)!)
    );
  }

  updateStadium(id: number, stadium: Partial<Stadium>): Observable<Stadium> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    return this.http.put<Stadium>(`${this.apiUrl}/${id}`, stadium, { headers });
  }

  deleteStadium(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  hardDeleteStadium(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}/hard`);
  }

  restoreStadium(id: number): Observable<Stadium> {
    return this.http.post<Stadium>(`${this.apiUrl}/${id}/restore`, {});
  }

  searchStadiums(query: string): Observable<Stadium[]> {
    return this.http.get<Stadium[]>(`${this.apiUrl}/search?q=${encodeURIComponent(query)}`);
  }

  getAiRecommendations(userId: number): Observable<any> {
    return this.http.get<any>(`${API_CONFIG.baseUrl}/ai/recommendations/${userId}`);
  }
}
