import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class TeamExternalService {

  private base = 'http://localhost:8081/api/teams';

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('accessToken') || '';
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type':  'application/json'
    });
  }

  getLogo(teamId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/${teamId}/logo`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of(null)));
  }

  getMotivation(teamId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/${teamId}/motivation`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of(null)));
  }

  generateDescription(teamId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/${teamId}/generate-description`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of(null)));
  }

  getAvatarMembers(teamId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.base}/${teamId}/avatar-members`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of([])));
  }

  getWeather(teamId: number): Observable<any> {
    return this.http.get<any>(
      `${this.base}/${teamId}/weather`,
      { headers: this.getHeaders() }
    ).pipe(catchError(() => of(null)));
  }
}
