import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export type ForumUserVote = 'LIKE' | 'DISLIKE' | null | undefined;

export interface ForumThread {
  id: number;
  title: string;
  content: string;
  authorId: number;
  authorUsername: string | null;
  /** USER | ADMIN | STADIUM_OWNER from API */
  authorRole?: string | null;
  parentId: number | null;
  replyToAuthorId: number | null;
  replyToAuthorUsername: string | null;
  createdAt: string;
  updatedAt: string;
  likeCount?: number;
  dislikeCount?: number;
  /** HAPPY | NEUTRAL | SAD | MAD when sentiment service enabled */
  sentimentMood?: string | null;
  sentimentScore?: number | null;
  sentimentRawLabel?: string | null;
  userVote?: ForumUserVote;
  replies: ForumThread[];
}

export interface ForumWritePayload {
  title?: string | null;
  content: string;
  authorId: number;
  parentId?: number | null;
}

export interface ForumVoteResult {
  id: number;
  likeCount: number;
  dislikeCount: number;
  userVote: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class ForumService {
  private readonly base = `${API_CONFIG.baseUrl}/forums`;

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<ForumThread[]> {
    return this.http.get<ForumThread[]>(this.base);
  }

  getById(id: number): Observable<ForumThread> {
    return this.http.get<ForumThread>(`${this.base}/${id}`);
  }

  create(payload: ForumWritePayload): Observable<ForumThread> {
    return this.http.post<ForumThread>(this.base, payload);
  }

  update(id: number, payload: ForumWritePayload): Observable<ForumThread> {
    return this.http.put<ForumThread>(`${this.base}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  vote(id: number, vote: 'LIKE' | 'DISLIKE' | 'NONE'): Observable<ForumVoteResult> {
    return this.http.post<ForumVoteResult>(`${this.base}/${id}/vote`, { vote });
  }
}
