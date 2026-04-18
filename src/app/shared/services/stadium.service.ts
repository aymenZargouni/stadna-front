import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Stadium } from '../models/stadium.model';

@Injectable({
  providedIn: 'root'
})
export class StadiumService {
  private apiUrl = 'http://localhost:8081/api/stadiums'; // Adjust if environment applies

  constructor(private http: HttpClient) {}

  getAllStadiums(): Observable<Stadium[]> {
    return this.http.get<Stadium[]>(this.apiUrl);
  }

  getStadiumById(id: number): Observable<Stadium> {
    return this.http.get<Stadium>(`${this.apiUrl}/${id}`);
  }
}
