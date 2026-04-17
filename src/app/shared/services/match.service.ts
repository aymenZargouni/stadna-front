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

  // Get casual matches
  getCasualMatches(): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/casual`);
  }

  // Get recommended matches for a user
  getRecommendedMatches(userId: number): Observable<Match[]> {
    return this.http.get<Match[]>(`${API_CONFIG.baseUrl}/recommendations/matches`, {
      params: { userId: userId.toString() }
    });
  }

  // User Profile management
  getUserProfile(userId: number): Observable<any> {
    return this.http.get<any>(`${API_CONFIG.baseUrl}/user-profiles/${userId}`);
  }

  saveUserProfile(profileData: any): Observable<any> {
    return this.http.post<any>(`${API_CONFIG.baseUrl}/user-profiles/save`, profileData);
  }

  // Create casual match
  createCasualMatch(matchData: {
    matchDate: string;
    skillLevel?: string;
    isPrivate?: boolean;
    matchCode?: string;
    description?: string;
    teamName?: string;
    creatorUserId: number;
    latitude?: number;
    longitude?: number;
    address?: string;
  }): Observable<Match> {
    return this.http.post<Match>(`${this.apiUrl}/casual`, matchData);
  }

  // Log user interaction for AI
  logInteraction(matchId: number, action: 'VIEWED' | 'JOINED' | 'DECLINED' | 'WISHLISTED'): Observable<void> {
    const userId = this.authService.session?.userId;
    if (!userId) return new Observable();
    return this.http.post<void>(`${API_CONFIG.baseUrl}/interactions/log`, { userId, matchId, action });
  }

  // Join casual match
  joinCasualMatch(matchId: number, side: 'home' | 'away', matchCode?: string, teamName?: string): Observable<Match> {
    const currentUserId = this.authService.session?.userId;
    
    if (!currentUserId) {
      throw new Error('User not authenticated');
    }
    
    return this.http.post<Match>(`${this.apiUrl}/${matchId}/join-casual`, { userId: currentUserId, side, matchCode, teamName });
  }

  // Search and Filter operations
  searchByTeamName(teamName: string): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/search`, { params: { teamName } });
  }

  filterByStatus(status: string): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/filter/status/${status}`);
  }

  filterByDateRange(startDate: string, endDate: string): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/filter/dates`, { 
      params: { startDate, endDate } 
    });
  }

  getMatchesWithAvailableSpots(): Observable<Match[]> {
    return this.http.get<Match[]>(`${this.apiUrl}/filter/available-spots`);
  }

  // Combined filter with all parameters
  getMatchesWithFilters(filters: {
    teamSearch?: string,
    status?: string,
    tournamentId?: number,
    startDate?: string,
    endDate?: string,
    availability?: string  // 'available' or 'full'
  }): Observable<Match[]> {
    let params: any = {};
    
    if (filters.teamSearch) params.teamSearch = filters.teamSearch;
    if (filters.status) params.status = filters.status;
    if (filters.tournamentId) params.tournamentId = filters.tournamentId.toString();
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;
    if (filters.availability) params.availability = filters.availability;
    
    return this.http.get<Match[]>(this.apiUrl, { params });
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
  joinMatch(matchId: number, teamId: number): Observable<Match> {
    // Get current user ID from auth service
    const currentUserId = this.authService.session?.userId;
    
    console.log('AuthService session:', this.authService.session);
    console.log('Current user ID from AuthService:', currentUserId);
    console.log('Team ID to join:', teamId);
    console.log('Is authenticated:', this.authService.isAuthenticated);
    
    if (!currentUserId) {
      throw new Error('User not authenticated');
    }
    
    console.log('Sending userId and teamId to backend:', { userId: currentUserId, teamId });
    return this.http.post<Match>(`${this.apiUrl}/${matchId}/join`, { userId: currentUserId, teamId });
  }

  leaveMatch(matchId: number): Observable<Match> {
    // Get current user ID from auth service
    const currentUserId = this.authService.session?.userId;
    
    if (!currentUserId) {
      throw new Error('User not authenticated');
    }
    
    console.log('Sending userId to leave match:', currentUserId);
    return this.http.post<Match>(`${this.apiUrl}/${matchId}/leave`, { userId: currentUserId });
  }

  // Get user's joined matches with team info
  getUserJoinedMatches(userId: number): Observable<{matchId: number, teamId: number}[]> {
    return this.http.get<{matchId: number, teamId: number}[]>(`${this.apiUrl}/user/${userId}/joined`);
  }
}
