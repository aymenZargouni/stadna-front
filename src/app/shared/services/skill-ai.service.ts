import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface SkillPrediction {
  predicted_zone: number;
  zone_probabilities: number[];
  confidence: number;
  method: string;
}

export interface SkillAnalysis {
  zone_frequencies: Record<string, number>;
  col_tendencies: Record<string, number>;
  row_tendencies: Record<string, number>;
  favorite_zone: number;
  variety_score: number;
  ai_difficulty: 'easy' | 'medium' | 'hard';
  tip: string;
  prediction: SkillPrediction;
}

@Injectable({ providedIn: 'root' })
export class SkillAiService {
  private readonly FLASK_URL = 'http://localhost:5000';

  constructor(private http: HttpClient) {}

  predict(shotHistory: number[]): Observable<SkillPrediction> {
    return this.http
      .post<SkillPrediction>(`${this.FLASK_URL}/api/skill/predict`, { shot_history: shotHistory })
      .pipe(catchError(() => of({
        predicted_zone: Math.floor(Math.random() * 6),
        zone_probabilities: Array(6).fill(1 / 6),
        confidence: 1 / 6,
        method: 'uniform'
      })));
  }

  analyze(shotHistory: number[]): Observable<SkillAnalysis> {
    return this.http
      .post<SkillAnalysis>(`${this.FLASK_URL}/api/skill/analyze`, { shot_history: shotHistory })
      .pipe(catchError(() => of(null as any)));
  }
}
