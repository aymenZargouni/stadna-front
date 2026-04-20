import { Injectable } from '@angular/core';

const LS_KEY = 'stadna.v1.storeViewedProducts';
const MAX_ITEMS = 30;

@Injectable({ providedIn: 'root' })
export class ProductViewHistoryService {
  record(productId: number): void {
    if (!Number.isFinite(productId) || productId <= 0) return;
    const prev = this.getViewedProductIds().filter((id) => id !== productId);
    const next = [productId, ...prev].slice(0, MAX_ITEMS);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage failures
    }
  }

  getViewedProductIds(): number[] {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v) && v > 0)
        .map((v) => Math.trunc(v));
    } catch {
      return [];
    }
  }
}
