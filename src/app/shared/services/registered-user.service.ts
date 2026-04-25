import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export type RegisteredUserRole = 'USER' | 'ADMIN' | 'STADIUM_OWNER' | 'MODERATOR';

export type UserBlockReason = 'ADMIN' | 'PASSWORD_ATTEMPTS';

export interface RegisteredUser {
  id: number;
  username: string;
  email: string;
  role: RegisteredUserRole;
  blocked?: boolean;
  /** Present when blocked; distinguishes admin action vs failed password lockout. */
  blockReason?: UserBlockReason | null;
  failedPasswordAttempts?: number;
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

  setBlocked(id: number, blocked: boolean): Observable<RegisteredUser> {
    return this.http.patch<RegisteredUser>(`${this.base}/${id}/blocked`, { blocked });
  }
}
