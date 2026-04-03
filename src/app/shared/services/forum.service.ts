import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface ForumThread {
  id: number;
  title: string;
  content: string;
  authorId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ForumWritePayload {
  title: string;
  content: string;
  authorId: number;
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
}
