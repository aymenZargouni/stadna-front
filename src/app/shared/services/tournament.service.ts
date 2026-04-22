import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tournament } from '../models/tournament.model';
import { API_CONFIG } from './api.config';

@Injectable({
  providedIn: 'root'
})
export class TournamentService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/tournaments`;

  constructor(private http: HttpClient) {}

  // GET operations (available to all authenticated users)
  getAll(): Observable<Tournament[]> {
    return this.http.get<Tournament[]>(this.apiUrl);
  }

  getById(id: number): Observable<Tournament> {
    return this.http.get<Tournament>(`${this.apiUrl}/${id}`);
  }

  // Search and Filter operations
  searchByName(name: string): Observable<Tournament[]> {
    return this.http.get<Tournament[]>(`${this.apiUrl}/search`, { params: { name } });
  }

  filterByStatus(status: string): Observable<Tournament[]> {
    return this.http.get<Tournament[]>(`${this.apiUrl}/filter/status/${status}`);
  }

  filterByDateRange(startDate: string, endDate: string): Observable<Tournament[]> {
    return this.http.get<Tournament[]>(`${this.apiUrl}/filter/dates`, { 
      params: { startDate, endDate } 
    });
  }

  // Combined filter with all parameters
  getTournamentsWithFilters(filters: {
    search?: string,
    status?: string,
    startDate?: string,
    endDate?: string
  }): Observable<Tournament[]> {
    let params: any = {};
    
    if (filters.search) params.search = filters.search;
    if (filters.status) params.status = filters.status;
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    
    return this.http.get<Tournament[]>(this.apiUrl, { params });
  }

  // POST operations (ADMIN only)
  create(tournament: Tournament): Observable<Tournament> {
    return this.http.post<Tournament>(this.apiUrl, tournament);
  }

  // PUT operations (ADMIN only)
  update(id: number, tournament: Tournament): Observable<Tournament> {
    return this.http.put<Tournament>(`${this.apiUrl}/${id}`, tournament);
  }

  // DELETE operations (ADMIN only)
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Smart Tournament Generator (ADMIN only)
  generate(id: number, config: { type: string, numberOfTeams: number }): Observable<Tournament> {
    return this.http.post<Tournament>(`${this.apiUrl}/${id}/generate`, config);
  }

  // Update Match Score (ADMIN only)
  updateMatchScore(matchId: number, homeScore: number, awayScore: number): Observable<any> {
    const url = `${API_CONFIG.baseUrl}/tournament-matches/${matchId}/score`;
    return this.http.put(url, { homeScore, awayScore });
  }
}
