import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

@Injectable({
  providedIn: 'root'
})
export class FantasyGameTeamService {
  private apiUrl = `${API_CONFIG.baseUrl}/fantasy-team`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  getById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  join(fantasyGameId: number, userId: number, teamName: string): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/join?fantasyGameId=${fantasyGameId}&userId=${userId}&teamName=${encodeURIComponent(teamName)}`,
      {}
    );
  }

  update(id: number, data: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  getByGame(fantasyGameId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/by-game/${fantasyGameId}`);
  }
}
