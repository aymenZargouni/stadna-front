import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_CONFIG } from './api.config';

export interface ChatReactions {
  [emoji: string]: number[];  // emoji → array of userIds
}

export interface ChatMessage {
  id?: number;
  fantasyGameId: number;
  userId: number;
  username: string;
  content: string;
  imageUrl?: string;
  audioUrl?: string;
  sentAt?: string;
  editedAt?: string;
  deleted?: boolean;
  type?: 'text' | 'image' | 'signal' | 'audio';
  reactions?: string;       // JSON string from backend
  seenByOthers?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  constructor(private http: HttpClient) {}

  getMessages(gameId: number, viewerId?: number): Observable<ChatMessage[]> {
    const url = viewerId
      ? `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat?viewerId=${viewerId}`
      : `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat`;
    return this.http.get<ChatMessage[]>(url);
  }

  sendMessage(gameId: number, msg: ChatMessage): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat`, msg);
  }

  editMessage(gameId: number, msgId: number, userId: number, content: string): Observable<ChatMessage> {
    return this.http.patch<ChatMessage>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/${msgId}`,
      { userId, content }
    );
  }

  deleteMessage(gameId: number, msgId: number, userId: number): Observable<void> {
    return this.http.delete<void>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/${msgId}?userId=${userId}`
    );
  }

  setTyping(gameId: number, userId: number, username: string): Observable<void> {
    return this.http.post<void>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/typing`,
      { userId, username }
    ).pipe(catchError(() => of(undefined as any)));
  }

  getTypingUsers(gameId: number, userId: number): Observable<string[]> {
    return this.http.get<string[]>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/typing?userId=${userId}`
    ).pipe(catchError(() => of([])));
  }

  markSeen(gameId: number, userId: number, lastMsgId: number): Observable<void> {
    return this.http.post<void>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/seen`,
      { userId, lastMsgId }
    ).pipe(catchError(() => of(undefined as any)));
  }

  getSeenStatus(gameId: number): Observable<{ [userId: number]: number }> {
    return this.http.get<{ [userId: number]: number }>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/seen-status`
    ).pipe(catchError(() => of({})));
  }

  reactToMessage(gameId: number, msgId: number, userId: number, emoji: string): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(
      `${API_CONFIG.baseUrl}/fantasy-game/${gameId}/chat/${msgId}/react`,
      { userId, emoji }
    );
  }

  uploadImage(file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ url: string }>(`${API_CONFIG.baseUrl}/upload/chat-image`, form);
  }

  uploadAudio(blob: Blob): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', blob, 'voice-message.webm');
    return this.http.post<{ url: string }>(`${API_CONFIG.baseUrl}/upload/chat-audio`, form);
  }
}
