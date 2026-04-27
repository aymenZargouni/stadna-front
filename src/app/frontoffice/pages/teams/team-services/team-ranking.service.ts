import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TeamRanking } from '../teams-models/team-ranking.model';

@Injectable({
  providedIn: 'root'
})
export class TeamRankingService {

  private apiUrl = 'http://localhost:8081/api/team-rankings';

  constructor(private http: HttpClient) {}

  getAll(): Observable<TeamRanking[]> {
    return this.http.get<TeamRanking[]>(this.apiUrl);
  }

  getById(id: number): Observable<TeamRanking> {
    return this.http.get<TeamRanking>(`${this.apiUrl}/${id}`);
  }

  create(ranking: Partial<TeamRanking>): Observable<TeamRanking> {
    return this.http.post<TeamRanking>(this.apiUrl, ranking);
  }

  update(id: number, ranking: Partial<TeamRanking>): Observable<TeamRanking> {
    return this.http.put<TeamRanking>(`${this.apiUrl}/${id}`, ranking);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getBySeason(season: number): Observable<TeamRanking[]> {
    return this.http.get<TeamRanking[]>(`${this.apiUrl}/season/${season}`);
  }

  getRankingTable(season: number): Observable<TeamRanking[]> {
    return this.http.get<TeamRanking[]>(`${this.apiUrl}/table/${season}`);
  }
}
