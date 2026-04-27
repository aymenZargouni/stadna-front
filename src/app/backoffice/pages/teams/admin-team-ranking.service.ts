import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class AdminTeamRankingService {

  private api = 'http://localhost:8081/api/team-rankings';

  constructor(private http: HttpClient) {}

  headers() {
    return {
      headers: new HttpHeaders({
        Authorization: 'Bearer ' + localStorage.getItem('token')
      })
    };
  }

  getAll() {
    return this.http.get<any[]>(this.api, this.headers());
  }

  create(data: any) {
    return this.http.post(this.api, data, this.headers());
  }

  update(id: number, data: any) {
    return this.http.put(`${this.api}/${id}`, data, this.headers());
  }

  delete(id: number) {
    return this.http.delete(`${this.api}/${id}`, this.headers());
  }
}
