import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TeamMember } from '../teams-models/team-member.model';

@Injectable({
  providedIn: 'root'
})
export class TeamMemberService {

  private api = 'http://localhost:8081/api/team-members';

  constructor(private http: HttpClient) {}

  private getAuthHeaders(): HttpHeaders {
    const raw = localStorage.getItem('stadna.auth');
    if (!raw) return new HttpHeaders();
    const session = JSON.parse(raw);
    if (!session?.accessToken) return new HttpHeaders();
    return new HttpHeaders({
      Authorization: `Bearer ${session.accessToken}`
    });
  }

  getByTeam(teamId: number): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.api}/team/${teamId}`, {
      headers: this.getAuthHeaders()
    });
  }

  add(member: Partial<TeamMember>): Observable<TeamMember> {
    return this.http.post<TeamMember>(this.api, member, {
      headers: this.getAuthHeaders()
    });
  }

  update(id: number, member: Partial<TeamMember>): Observable<TeamMember> {
    return this.http.put<TeamMember>(`${this.api}/${id}`, member, {
      headers: this.getAuthHeaders()
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`, {
      headers: this.getAuthHeaders()
    });
  }
  requestJoin(payload: Partial<TeamMember>): Observable<TeamMember> {
    return this.http.post<TeamMember>(`${this.api}/join`, payload);
  }

  getPending(teamId: number): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.api}/pending/${teamId}`);
  }

  accept(id: number): Observable<TeamMember> {
    return this.http.put<TeamMember>(`${this.api}/accept/${id}`, {});
  }

  reject(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/reject/${id}`);
  }
  getMyStatus(userId: number): Observable<any> {
    return this.http.get<any>(`${this.api}/my-status/${userId}`);
  }
}
