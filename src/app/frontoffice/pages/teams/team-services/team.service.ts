import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { Team } from '../teams-models/team.model';
import { AuthService } from '../../../../auth/services/auth.service';
import { TeamRanking } from '../teams-models/team-ranking.model';
import { TeamMember } from '../teams-models/team-member.model';

@Injectable({ providedIn: 'root' })
export class TeamService {

  private api = 'http://localhost:8081/api/teams';

  constructor(private http: HttpClient, private auth: AuthService) {}

  private getHeaders(): HttpHeaders {
    const token = this.auth.accessToken;
    return new HttpHeaders({ Authorization: token ? `Bearer ${token}` : '' });
  }

  getMyTeams(userId: number): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.api}/my-teams/${userId}`);
  }

  getAll(): Observable<Team[]> {
    return this.http.get<Team[]>(this.api, { headers: this.getHeaders() });
  }

  create(team: Team): Observable<Team> {
    const session = this.auth.session;
    if (session) team.captainId = session.userId;
    return this.http.post<Team>(this.api, team, { headers: this.getHeaders() });
  }

  update(id: number, team: Team): Observable<Team> {
    return this.http.put<Team>(`${this.api}/${id}`, team,
      { headers: this.getHeaders() });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`,
      { headers: this.getHeaders() });
  }

  createWithMatch(name: string, matchId: number): Observable<Team> {
    const captainId = this.auth.session?.userId;
    return this.http.post<Team>(`${this.api}/with-match`,
      { name, captainId, matchId }, { headers: this.getHeaders() });
  }

  linkMatch(teamId: number, matchId: number): Observable<Team> {
    return this.http.patch<Team>(`${this.api}/${teamId}/link-match/${matchId}`,
      {}, { headers: this.getHeaders() });
  }

  startMatch(teamId: number): Observable<Team> {
    return this.http.patch<Team>(`${this.api}/${teamId}/start`,
      {}, { headers: this.getHeaders() });
  }

  closeTeam(teamId: number, homeScore?: number,
            awayScore?: number): Observable<Team> {
    return this.http.patch<Team>(`${this.api}/${teamId}/close`,
      { homeScore, awayScore }, { headers: this.getHeaders() });
  }

  getMembersByTeam(teamId: number): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.api}/${teamId}/members`,
      { headers: this.getHeaders() });
  }

  addMember(teamId: number, userId: number,
            position: string): Observable<TeamMember> {
    return this.http.post<TeamMember>(`${this.api}/${teamId}/members`,
      { userId, position }, { headers: this.getHeaders() });
  }

  getByStatus(status: string): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.api}/status/${status}`,
      { headers: this.getHeaders() });
  }

  getScheduledMatches(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/matches/scheduled`,
      { headers: this.getHeaders() });
  }

  getGlobalRankings(): Observable<TeamRanking[]> {
    return this.http.get<TeamRanking[]>(`${this.api}/rankings`,
      { headers: this.getHeaders() });
  }

  getTeamStatusInfo(teamId: number): Observable<any> {
    return this.http.get<any>(`${this.api}/${teamId}/status`,
      { headers: this.getHeaders() });
  }

  getNearbyTeams(lat: number, lng: number,
                 radiusKm = 10): Observable<any[]> {
    const params = new HttpParams()
      .set('lat', lat).set('lng', lng).set('radius', radiusKm);
    return this.http.get<any[]>(`${this.api}/nearby`,
      { headers: this.getHeaders(), params });
  }

  getExploreTeams(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/explore`,
      { headers: this.getHeaders() });
  }

  getAvailablePlayers(teamId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/${teamId}/available-players`,
      { headers: this.getHeaders() });
  }

  getCalendar(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/calendar`,
      { headers: this.getHeaders() });
  }

  getWeeklyCalendar(): Observable<any> {
    return this.http.get<any>(`${this.api}/calendar/weekly`,
      { headers: this.getHeaders() });
  }

  getStrength(teamId: number): Observable<any> {
    return this.http.get<any>(`${this.api}/${teamId}/strength`,
      { headers: this.getHeaders() });
  }

  getDashboard(): Observable<any> {
    return this.http.get<any>(`${this.api}/dashboard`,
      { headers: this.getHeaders() });
  }

  // ── HISTORIQUE ──
  getUserHistory(userId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/history/user/${userId}`,
      { headers: this.getHeaders() });
  }

  getTeamHistory(teamId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/${teamId}/history`,
      { headers: this.getHeaders() });
  }
  getMlRecommendations(teamId: number): Observable<any> {
    return this.http.get<any>(
      `${this.api}/${teamId}/ml-recommend`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of(null)));
  }
}
