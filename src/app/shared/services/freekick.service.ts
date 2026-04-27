import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface FreekickChallenge {
  id?: number;
  name: string;
  description: string;
  wallSize: number;       // 3-5
  keeperSpeed: number;    // 0.3-0.9
  maxAttempts: number;
  active: boolean;
}

export interface FreekickAttempt {
  id?: number;
  challengeId?: number;
  userId: number;
  username: string;
  score: number;
  goals: number;
  kicks: number;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class FreekickService {
  private base = `${API_CONFIG.baseUrl}/freekick`;
  constructor(private http: HttpClient) {}

  getChallenges(): Observable<FreekickChallenge[]> {
    return this.http.get<FreekickChallenge[]>(this.base);
  }
  getChallengeById(id: number): Observable<FreekickChallenge> {
    return this.http.get<FreekickChallenge>(`${this.base}/${id}`);
  }
  createChallenge(dto: FreekickChallenge): Observable<FreekickChallenge> {
    return this.http.post<FreekickChallenge>(this.base, dto);
  }
  updateChallenge(id: number, dto: FreekickChallenge): Observable<FreekickChallenge> {
    return this.http.put<FreekickChallenge>(`${this.base}/${id}`, dto);
  }
  deleteChallenge(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
  submitAttempt(challengeId: number, attempt: FreekickAttempt): Observable<FreekickAttempt> {
    return this.http.post<FreekickAttempt>(`${this.base}/${challengeId}/attempt`, attempt);
  }
  getLeaderboard(challengeId: number): Observable<FreekickAttempt[]> {
    return this.http.get<FreekickAttempt[]>(`${this.base}/${challengeId}/leaderboard`);
  }
}
