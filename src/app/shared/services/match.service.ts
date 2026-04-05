import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Match } from '../models/match.model';
import { API_CONFIG } from './api.config';
import { AuthService } from '../../auth/services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class MatchService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/matches`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  // GET operations (available to all authenticated users)
  getAll(): Observable<Match[]> {
    return this.http.get<Match[]>(this.apiUrl);
  }

  getById(id: number): Observable<Match> {
    return this.http.get<Match>(`${this.apiUrl}/${id}`);
  }

  getByTournament(tournamentId: number): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/tournament/${tournamentId}`);
  }

  // POST operations (ADMIN only)
  create(match: Match): Observable<Match> {
    return this.http.post<Match>(this.apiUrl, match);
  }

  createForTournament(tournamentId: number, match: Match): Observable<Match> {
    return this.http.post<Match>(`${this.apiUrl}/tournament/${tournamentId}`, match);
  }

  // PUT operations (ADMIN only)
  update(id: number, match: Match): Observable<Match> {
    return this.http.put<Match>(`${this.apiUrl}/${id}`, match);
  }

  // DELETE operations (ADMIN only)
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // User participation operations
  joinMatch(matchId: number): Observable<Match> {
    // Get current user ID from auth service
    const currentUserId = this.authService.session?.userId;
    
    console.log('AuthService session:', this.authService.session);
    console.log('Current user ID from AuthService:', currentUserId);
    console.log('Is authenticated:', this.authService.isAuthenticated);
    
    if (!currentUserId) {
      throw new Error('User not authenticated');
    }
    
    console.log('Sending userId to backend:', currentUserId);
    return this.http.post<Match>(`${this.apiUrl}/${matchId}/join`, { userId: currentUserId });
  }

  leaveMatch(matchId: number): Observable<Match> {
    return this.http.post<Match>(`${this.apiUrl}/${matchId}/leave`, {});
  }
}
