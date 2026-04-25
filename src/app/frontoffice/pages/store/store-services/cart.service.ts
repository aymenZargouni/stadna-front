import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { API_CONFIG } from '../../../../shared/services/api.config';
import type { StoreOrder } from '../store-models/order.model';

export type PaymentMethod = 'CASH' | 'CARD' | 'EDINAR';

export interface CheckoutPayload {
  shippingAddress: string;
  recipientName: string;
  recipientPhone: string;
  paymentMethod: PaymentMethod;
}

export interface PaymentInit {
  provider: 'CARD' | 'EDINAR';
  state: 'NOT_CONFIGURED' | 'READY' | string;
  reference: string;
  amount: number;
  currency: string;
  redirectUrl?: string | null;
  formFields?: Record<string, string> | null;
  /** Konnect paymentRef after init-payment */
  gatewayPaymentRef?: string | null;
}

export interface CheckoutResponse {
  order: StoreOrder;
  payment: PaymentInit | null;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly base = `${API_CONFIG.baseUrl}/cart`;

  private readonly countSubject = new BehaviorSubject<number>(0);
  readonly count$ = this.countSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  getCart(): Observable<StoreOrder> {
    return this.http.get<StoreOrder>(`${this.base}`);
  }

  addItem(productId: number, quantity = 1): Observable<StoreOrder> {
    const q = Math.max(1, quantity);
    return this.http
      .post<StoreOrder>(`${this.base}/items`, {}, {
        params: { productId: String(productId), quantity: String(q) }
      })
      .pipe(tap(() => this.refreshCount()));
  }

  updateQuantity(productId: number, quantity: number): Observable<StoreOrder> {
    return this.http
      .put<StoreOrder>(`${this.base}/items/${productId}`, { quantity })
      .pipe(tap(() => this.refreshCount()));
  }

  removeItem(productId: number): Observable<StoreOrder> {
    return this.http
      .delete<StoreOrder>(`${this.base}/items/${productId}`)
      .pipe(tap(() => this.refreshCount()));
  }

  checkout(payload: CheckoutPayload): Observable<CheckoutResponse> {
    return this.http.post<CheckoutResponse>(`${this.base}/checkout`, payload).pipe(
      tap(() => {
        this.refreshCount();
      })
    );
  }

  refreshCount(): void {
    this.http.get<number>(`${this.base}/count`).subscribe({
      next: (n) => this.countSubject.next(n),
      error: () => this.countSubject.next(0)
    });
  }

  clearCount(): void {
    this.countSubject.next(0);
  }
}
