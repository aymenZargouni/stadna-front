import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export type RegisteredUserRole = 'USER' | 'ADMIN' | 'MODERATOR';

export interface RegisteredUser {
  id: number;
  username: string;
  email: string;
  role: RegisteredUserRole;
}

@Injectable({
  providedIn: 'root'
})
export class RegisteredUserService {
  private readonly base = `${API_CONFIG.baseUrl}/users`;

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<RegisteredUser[]> {
    return this.http.get<RegisteredUser[]>(this.base);
  }
}
