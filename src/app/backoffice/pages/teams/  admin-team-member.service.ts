import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminTeamMemberService {

  private api = 'http://localhost:8081/api/team-members';

  constructor(private http: HttpClient) {}

  private headers() {
    return {
      headers: new HttpHeaders({
        Authorization: 'Bearer ' + localStorage.getItem('token'),
        'Content-Type': 'application/json'
      })
    };
  }

  getByTeam(teamId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/team/${teamId}`, this.headers());
  }

  // ─────────────────────────────────────────────────────────────────
  //  CORRECTION PRINCIPALE
  //
  //  AVANT : this.http.post(this.api, data)
  //    → POST /api/team-members avec @Valid @RequestBody TeamMember
  //    → 400 car Jackson / Bean Validation rejette le payload partiel
  //
  //  APRÈS : this.http.post(this.api + '/admin', data)
  //    → POST /api/team-members/admin
  //    → Endpoint dédié qui reçoit un Map<String, Object> simple
  //    → Pas de @Valid, conversion enum faite côté Java
  //    → Payload attendu : { teamId, userId, position, isActive? }
  // ─────────────────────────────────────────────────────────────────
  create(data: { teamId: number; userId: number; position: string; isActive?: boolean }): Observable<any> {
    const payload = {
      teamId:   data.teamId,
      userId:   data.userId,
      position: data.position,   // "GK" | "CB" | "CM" | "FW"
      isActive: data.isActive ?? true
    };
    return this.http.post(`${this.api}/admin`, payload, this.headers());
  }

  update(id: number, data: any): Observable<any> {
    return this.http.put(`${this.api}/${id}`, data, this.headers());
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.api}/${id}`, this.headers());
  }
}
