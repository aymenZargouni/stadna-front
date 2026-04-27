// TODO: PROVISIONAL — remove once integrated with colleague's module
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export type Position = 'GK' | 'CB' | 'CM' | 'FW';

export interface TeamMember {
  id: number;
  teamId: number;
  userId: number;
  position: Position;
  price: number;
  isActive: boolean;
  joinDate: string;
  user?: {
    id: number;
    username?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

@Injectable({ providedIn: 'root' })
export class TeamMemberService {
  private apiUrl = `${API_CONFIG.baseUrl}/team-members`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(this.apiUrl);
  }

  getById(id: number): Observable<TeamMember> {
    return this.http.get<TeamMember>(`${this.apiUrl}/${id}`);
  }
}
