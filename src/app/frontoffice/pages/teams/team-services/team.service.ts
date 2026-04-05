import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import {Observable, of} from 'rxjs';
import { Team } from '../teams-models/team.model';
import { AuthService } from '../../../../auth/services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class TeamService {
  private api = 'http://localhost:8081/api/teams';

  constructor(private http: HttpClient, private auth: AuthService) {}

  private getHeaders(): HttpHeaders {
    const token = this.auth.accessToken;
    return new HttpHeaders({
      Authorization: token ? `Bearer ${token}` : ''
    });
  }
  getMyTeams(userId: number) {
    return this.http.get<Team[]>(`${this.api}/my-teams/${userId}`);
  }
  getAll(): Observable<Team[]> {
    return this.http.get<Team[]>(this.api, { headers: this.getHeaders(), responseType: 'json' });
  }

  create(team: Team) {
    const session = this.auth.session;
    if (session) {
      team.captainId = session.userId;
    }
    return this.http.post<Team>(this.api, team, { headers: this.getHeaders(), responseType: 'json' });
  }

  update(id: number, team: Team) {
    return this.http.put<Team>(`${this.api}/${id}`, team, { headers: this.getHeaders(), responseType: 'json' });
  }

  delete(id: number) {
    return this.http.delete(`${this.api}/${id}`, { headers: this.getHeaders(), responseType: 'json' });
  }
}
