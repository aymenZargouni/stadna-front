import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, interval, switchMap, takeWhile, map } from 'rxjs';
import { API_CONFIG } from './api.config';
import {
  VarAnalysis,
  VarAnalysisResult,
  VarStatusResponse,
  ChatMessage
} from '../models/var-analysis.model';

@Injectable({ providedIn: 'root' })
export class VarProService {
  private readonly base = `${API_CONFIG.baseUrl}/var`;

  constructor(private http: HttpClient) {}

  // ─────────────────────────────────────────────────────────────────────────
  // Upload & Analysis
  // ─────────────────────────────────────────────────────────────────────────

  uploadClip(
    videoFile: File,
    decisionType: string = 'auto',
    userId?: number
  ): Observable<VarAnalysis> {
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('decision_type', decisionType);
    if (userId) formData.append('user_id', userId.toString());

    // Upload directly to Flask to avoid Spring Boot multipart proxy buffering issues
    return this.http.post<any>('http://localhost:5000/api/var/upload-clip', formData).pipe(
      map(r => ({ jobId: r.job_id, status: r.status ?? 'queued' } as VarAnalysis))
    );
  }

  getStatus(jobId: string): Observable<VarAnalysis> {
    return this.http.get<VarAnalysis>(`${this.base}/status/${jobId}`);
  }

  getResult(jobId: string): Observable<VarAnalysis> {
    return this.http.get<VarAnalysis>(`${this.base}/result/${jobId}`);
  }

  /** Poll status every 2 seconds until completed or failed. */
  pollUntilComplete(jobId: string): Observable<VarAnalysis> {
    return interval(2000).pipe(
      switchMap(() => this.getStatus(jobId)),
      takeWhile(
        (status) => status.status !== 'completed' && status.status !== 'failed',
        true  // emit the terminal value too
      )
    );
  }

  get3DScene(jobId: string): Observable<any> {
    return this.http.get<any>(`${this.base}/3d-view/${jobId}`);
  }

  reAnalyze(jobId: string, decisionType: string): Observable<VarAnalysis> {
    return this.http.post<VarAnalysis>(`${this.base}/re-analyze`, {
      job_id: jobId,
      decision_type: decisionType
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Chat
  // ─────────────────────────────────────────────────────────────────────────

  sendMessage(
    sessionId: string,
    message: string,
    jobId?: string
  ): Observable<{ message: string; tool_calls?: any[]; audio_url?: string }> {
    return this.http.post<any>(`${this.base}/chat/${sessionId}`, {
      message,
      jobId: jobId ?? ''
    });
  }

  sendVoice(
    sessionId: string,
    audioBlob: Blob,
    jobId?: string,
    language: string = 'en'
  ): Observable<{
    transcription: string;
    message: string;
    tool_calls?: any[];
    audio_url?: string;
  }> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'voice.webm');
    formData.append('jobId', jobId ?? '');
    formData.append('language', language);
    return this.http.post<any>(`${this.base}/voice/${sessionId}`, formData);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // History
  // ─────────────────────────────────────────────────────────────────────────

  getUserHistory(userId: number): Observable<VarAnalysis[]> {
    return this.http.get<VarAnalysis[]>(`${this.base}/history/${userId}`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Admin
  // ─────────────────────────────────────────────────────────────────────────

  getAllAnalyses(): Observable<VarAnalysis[]> {
    return this.http.get<VarAnalysis[]>(`${this.base}/admin/all`);
  }

  getAdminStats(): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.base}/admin/stats`);
  }

  deleteAnalysis(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/${id}`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Utilities
  // ─────────────────────────────────────────────────────────────────────────

  getAnnotatedVideoUrl(jobId: string): string {
    return `http://localhost:5000/api/var/video/annotated_${jobId}.mp4`;
  }

  getVerdictLabel(verdict?: string): string {
    const labels: Record<string, string> = {
      OFFSIDE: 'OFFSIDE',
      ONSIDE: 'ONSIDE — Play On',
      GOAL: 'GOAL CONFIRMED',
      NO_GOAL: 'NO GOAL',
      FOUL: 'FOUL',
      NO_FOUL: 'NO FOUL — Play On',
      RED_CARD_FOUL: 'RED CARD FOUL',
      BORDERLINE_FOUL: 'BORDERLINE — No Foul',
      HANDBALL: 'HANDBALL',
      ACCIDENTAL_HANDBALL: 'ACCIDENTAL HANDBALL',
      NO_HANDBALL: 'NO HANDBALL',
      INCONCLUSIVE: 'INCONCLUSIVE'
    };
    return verdict ? (labels[verdict] ?? verdict) : '—';
  }

  generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
