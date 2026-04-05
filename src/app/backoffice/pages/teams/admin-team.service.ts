import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Team {
  id?: number;
  name: string;
  captainId?: number;

  captain?: {
    id: number;
    username: string;
  };

  creationDate?: string;
}
@Injectable({
  providedIn: 'root'
})
export class AdminTeamService {

  private api = 'http://localhost:8081/api/teams';

  constructor(private http: HttpClient) {}

  private getHeaders() {
    const token = localStorage.getItem('token');
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${token}`
      })
    };
  }

  getAll(): Observable<Team[]> {
    return this.http.get<Team[]>(this.api, this.getHeaders());
  }

  create(team: Team): Observable<Team> {
    return this.http.post<Team>(this.api, team, this.getHeaders());
  }

  update(id: number, team: Team): Observable<Team> {
    return this.http.put<Team>(`${this.api}/${id}`, team, this.getHeaders());
  }

  delete(id: number) {
    return this.http.delete(`${this.api}/${id}`, this.getHeaders());
  }
}
