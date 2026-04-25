import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Subscription, interval } from 'rxjs';
import { switchMap, tap } from 'rxjs/operators';
import { API_CONFIG } from '../../shared/services/api.config';
import type { Product } from '../../frontoffice/pages/store/store-models/product.model';

export interface InventoryAlertsPayload {
  lowStockThreshold: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
}

@Injectable({ providedIn: 'root' })
export class AdminInventoryAlertsService {
  private readonly url = `${API_CONFIG.baseUrl}/admin/store/inventory-alerts`;

  private readonly subject = new BehaviorSubject<InventoryAlertsPayload | null>(null);
  readonly alerts$ = this.subject.asObservable();

  private pollSub?: Subscription;

  constructor(private readonly http: HttpClient) {}

  get snapshot(): InventoryAlertsPayload | null {
    return this.subject.value;
  }

  get totalAlertCount(): number {
    const s = this.subject.value;
    if (!s) return 0;
    return s.lowStockCount + s.outOfStockCount;
  }

  refresh(): void {
    this.http.get<InventoryAlertsPayload>(this.url, { params: { threshold: '5' } }).subscribe({
      next: (data) => this.subject.next(data),
      error: () => this.subject.next(null)
    });
  }

  /** Poll while admin backoffice is open (e.g. every 60s). */
  startPolling(periodMs = 60_000): void {
    this.stopPolling();
    this.refresh();
    this.pollSub = interval(periodMs)
      .pipe(switchMap(() => this.http.get<InventoryAlertsPayload>(this.url, { params: { threshold: '5' } })))
      .subscribe({
        next: (data) => this.subject.next(data),
        error: () => {}
      });
  }

  stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = undefined;
  }

}
