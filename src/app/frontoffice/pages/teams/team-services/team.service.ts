import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import {Observable, of} from 'rxjs';
import { Team } from '../teams-models/team.model';
import { AuthService } from '../../../../auth/services/auth.service';
import {TeamRanking} from '../teams-models/team-ranking.model';
import {TeamMember} from '../teams-models/team-member.model';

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

  createWithMatch(name: string, matchId: number): Observable<Team> {
    const captainId = this.auth.session?.userId;
    return this.http.post<Team>(
      `${this.api}/with-match`,
      { name, captainId, matchId },
      { headers: this.getHeaders() }
    );
  }

  /**
   * Récupère les équipes filtrées par statut : ACTIVE | IN_MATCH | CLOSED
   */
  getByStatus(status: 'ACTIVE' | 'IN_MATCH' | 'CLOSED'): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.api}/status/${status}`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Récupère les membres actifs d'une équipe.
   */
  getMembersByTeam(teamId: number): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.api}/${teamId}/members`, {
      headers: this.getHeaders()
    });
  }
  linkMatch(teamId: number, matchId: number): Observable<Team> {
    return this.http.patch<Team>(
      `${this.api}/${teamId}/link-match/${matchId}`,
      {},
      { headers: this.getHeaders() }
    );
  }

// Récupérer les matchs disponibles (SCHEDULED)
  getScheduledMatches(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.api}/matches/scheduled`,
      { headers: this.getHeaders() }
    );
  }

  /**
   * Ajoute un membre à une équipe ACTIVE (max 7).
   */
  addMember(teamId: number, userId: number, position: string): Observable<TeamMember> {
    return this.http.post<TeamMember>(
      `${this.api}/${teamId}/members`,
      { userId, position },
      { headers: this.getHeaders() }
    );
  }

  /**
   * (Le scheduler Spring Boot le fait aussi automatiquement)
   */
  startMatch(teamId: number): Observable<Team> {
    return this.http.patch<Team>(
      `${this.api}/${teamId}/start`,
      {},
      { headers: this.getHeaders() }
    );
  }

  /**
   * Ferme l'équipe + libère les membres + met à jour le classement.
   */
  closeTeam(teamId: number, homeScore?: number, awayScore?: number): Observable<Team> {
    return this.http.patch<Team>(
      `${this.api}/${teamId}/close`,
      { homeScore, awayScore },
      { headers: this.getHeaders() }
    );
  }

  /**
   * Classement général trié par points décroissants.
   */
  getGlobalRankings(): Observable<TeamRanking[]> {
    return this.http.get<TeamRanking[]>(`${this.api}/rankings`, {
      headers: this.getHeaders()
    });
  }

  getCalendar(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/calendar`, {
      headers: this.getHeaders()
    });
  }
}
