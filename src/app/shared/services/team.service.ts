import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Team } from '../models/team.model';
import { API_CONFIG } from './api.config';

@Injectable({
  providedIn: 'root'
})
export class TeamService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/teams`;

  constructor(private http: HttpClient) {}

  // GET operations (available to all authenticated users)
  getAll(): Observable<Team[]> {
    return this.http.get<Team[]>(this.apiUrl);
  }

  getById(id: number): Observable<Team> {
    return this.http.get<Team>(`${this.apiUrl}/${id}`);
  }

  // POST operations (ADMIN only)
  create(team: Team): Observable<Team> {
    return this.http.post<Team>(this.apiUrl, team);
  }

  // PUT operations (ADMIN only)
  update(id: number, team: Team): Observable<Team> {
    return this.http.put<Team>(`${this.apiUrl}/${id}`, team);
  }

  // DELETE operations (ADMIN only)
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
