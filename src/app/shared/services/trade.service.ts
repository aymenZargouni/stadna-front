import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface TradeOffer {
  id?: number;
  fantasyGameId: number;
  senderTeamId: number;
  senderTeamName?: string;
  senderUserId?: number;
  senderUsername?: string;
  receiverTeamId: number;
  receiverTeamName?: string;
  receiverUserId?: number;
  receiverUsername?: string;
  offeredPlayerId: number;
  offeredPlayerName: string;
  offeredPlayerPosition: string;
  offeredPlayerPrice: number;
  requestedPlayerId: number;
  requestedPlayerName: string;
  requestedPlayerPosition: string;
  requestedPlayerPrice: number;
  status?: string;
  createdAt?: string;
  respondedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class TradeService {
  private api = `${API_CONFIG.baseUrl}/trades`;

  constructor(private http: HttpClient) {}

  createOffer(offer: TradeOffer): Observable<TradeOffer> {
    return this.http.post<TradeOffer>(this.api, offer);
  }

  acceptOffer(id: number): Observable<TradeOffer> {
    return this.http.put<TradeOffer>(`${this.api}/${id}/accept`, {});
  }

  rejectOffer(id: number): Observable<TradeOffer> {
    return this.http.put<TradeOffer>(`${this.api}/${id}/reject`, {});
  }

  cancelOffer(id: number): Observable<TradeOffer> {
    return this.http.put<TradeOffer>(`${this.api}/${id}/cancel`, {});
  }

  getIncoming(teamId: number): Observable<TradeOffer[]> {
    return this.http.get<TradeOffer[]>(`${this.api}/incoming/${teamId}`);
  }

  getOutgoing(teamId: number): Observable<TradeOffer[]> {
    return this.http.get<TradeOffer[]>(`${this.api}/outgoing/${teamId}`);
  }

  getAll(): Observable<TradeOffer[]> {
    return this.http.get<TradeOffer[]>(this.api);
  }

  getByGame(gameId: number): Observable<TradeOffer[]> {
    return this.http.get<TradeOffer[]>(`${this.api}/game/${gameId}`);
  }
}
