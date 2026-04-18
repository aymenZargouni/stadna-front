import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';

export interface ChatMessage {
  id?: number;
  type: string;
  targetId?: number;
  content: string;
  audioUrl?: string;
  senderId?: number;
  senderUsername?: string;
  timestamp?: string;
  messageType?: string;
  sender?: {
    id: number;
    username: string;
    firstName?: string;
    lastName?: string;
  };
  team?: { id: number };
  match?: { id: number };
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private ws: WebSocket | null = null;
  private messageSubject = new Subject<ChatMessage>();
  public messages$ = this.messageSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Connect to WebSocket
  connect(userId: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    this.ws = new WebSocket(`ws://localhost:8081/ws?userId=${userId}`);

    this.ws.onopen = () => {
      console.log('Connected to chat WebSocket');
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        this.messageSubject.next(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('Disconnected from chat WebSocket');
      // Attempt to reconnect after 3 seconds
      setTimeout(() => this.connect(userId), 3000);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  // Subscribe to team chat
  subscribeToTeam(teamId: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const subscription = { type: 'subscribe_team', targetId: teamId };
      console.log('Subscribing to team:', subscription);
      this.ws.send(JSON.stringify(subscription));
    } else {
      console.error('Cannot subscribe to team - WebSocket not ready. State:', this.ws?.readyState);
    }
  }

  // Subscribe to match chat
  subscribeToMatch(matchId: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const subscription = { type: 'subscribe_match', targetId: matchId };
      console.log('Subscribing to match:', subscription);
      this.ws.send(JSON.stringify(subscription));
    } else {
      console.error('Cannot subscribe to match - WebSocket not ready. State:', this.ws?.readyState);
    }
  }

  // Unsubscribe from team chat
  unsubscribeFromTeam(teamId: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const unsubscribe = { type: 'unsubscribe_team', targetId: teamId };
      console.log('Unsubscribing from team:', unsubscribe);
      this.ws.send(JSON.stringify(unsubscribe));
    }
  }

  // Unsubscribe from match chat
  unsubscribeFromMatch(matchId: number): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const unsubscribe = { type: 'unsubscribe_match', targetId: matchId };
      console.log('Unsubscribing from match:', unsubscribe);
      this.ws.send(JSON.stringify(unsubscribe));
    }
  }

  // Send text message to team
  sendTeamMessage(teamId: number, senderId: number, content: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: 'team_text',
        targetId: teamId,
        content: content,
        senderId: senderId
      };
      console.log('Sending team message via WebSocket:', message);
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not ready for team message. State:', this.ws?.readyState);
    }
  }

  // Send text message to match
  sendMatchMessage(matchId: number, senderId: number, content: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: 'match_text',
        targetId: matchId,
        content: content,
        senderId: senderId
      };
      console.log('Sending match message via WebSocket:', message);
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not ready for match message. State:', this.ws?.readyState);
    }
  }

  // Upload audio file
  uploadAudio(file: File): Observable<{ audioUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ audioUrl: string }>(`http://localhost:8081/api/chat/upload-audio`, formData);
  }

  // Send audio message to team
  sendTeamAudioMessage(teamId: number, senderId: number, audioUrl: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: 'team_audio',
        targetId: teamId,
        audioUrl: audioUrl,
        senderId: senderId
      };
      console.log('Sending team audio message via WebSocket:', message);
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not ready for team audio message. State:', this.ws?.readyState);
    }
  }

  // Send audio message to match
  sendMatchAudioMessage(matchId: number, senderId: number, audioUrl: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const message = {
        type: 'match_audio',
        targetId: matchId,
        audioUrl: audioUrl,
        senderId: senderId
      };
      console.log('Sending match audio message via WebSocket:', message);
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket not ready for match audio message. State:', this.ws?.readyState);
    }
  }

  // Get team chat history
  getTeamChatHistory(teamId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`http://localhost:8081/api/chat/team/${teamId}/history`);
  }

  // Get match chat history
  getMatchChatHistory(matchId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`http://localhost:8081/api/chat/match/${matchId}/history`);
  }

  // Disconnect WebSocket
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
