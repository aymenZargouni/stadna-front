import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../../shared/services/api.config';
import type { OrderStatus, StoreOrder } from '../store-models/order.model';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly base = `${API_CONFIG.baseUrl}/orders`;

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<StoreOrder[]> {
    return this.http.get<StoreOrder[]>(`${this.base}/getAllOrders`);
  }

  getById(id: number): Observable<StoreOrder> {
    return this.http.get<StoreOrder>(`${this.base}/getOrderById/${id}`);
  }

  /** Safe status update — backend loads line items before save */
  updateStatus(id: number, status: OrderStatus): Observable<StoreOrder> {
    return this.http.patch<StoreOrder>(`${this.base}/updateOrderStatus/${id}`, { status });
  }
}
