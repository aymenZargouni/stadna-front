import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface SkillChallenge {
  id: number;
  name: string;
  description: string;
  maxScore: number;
  gameType: string; // e.g. PENALTY_SHOOTING
}

export interface ChallengeAttempt {
  id: number;
  userId: number;
  username: string;
  challengeId: number;
  score: number;
  attemptTime: string;
}

@Injectable({ providedIn: 'root' })
export class SkillChallengeService {
  private apiUrl = `${API_CONFIG.baseUrl}/challenges`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<SkillChallenge[]> {
    return this.http.get<SkillChallenge[]>(this.apiUrl);
  }

  getById(id: number): Observable<SkillChallenge> {
    return this.http.get<SkillChallenge>(`${this.apiUrl}/${id}`);
  }

  create(dto: Partial<SkillChallenge>): Observable<SkillChallenge> {
    return this.http.post<SkillChallenge>(this.apiUrl, dto);
  }

  update(id: number, dto: Partial<SkillChallenge>): Observable<SkillChallenge> {
    return this.http.put<SkillChallenge>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  submitAttempt(challengeId: number, userId: number, score: number): Observable<ChallengeAttempt> {
    return this.http.post<ChallengeAttempt>(`${this.apiUrl}/${challengeId}/attempt`, { userId, score });
  }

  getLeaderboard(challengeId: number): Observable<ChallengeAttempt[]> {
    return this.http.get<ChallengeAttempt[]>(`${this.apiUrl}/${challengeId}/leaderboard`);
  }

  getMyAttempts(challengeId: number, userId: number): Observable<ChallengeAttempt[]> {
    return this.http.get<ChallengeAttempt[]>(`${this.apiUrl}/${challengeId}/my-attempts?userId=${userId}`);
  }
}
