import { Injectable } from '@angular/core';

const LS_KEY = 'stadna.v1.storeSearchQueries';
const MAX = 15;

/**
 * Persists recent store search strings (client-only) for recommendations.
 */
@Injectable({ providedIn: 'root' })
export class StoreSearchHistoryService {
  record(raw: string): void {
    const q = raw.trim().toLowerCase();
    if (q.length < 2) return;
    const prev = this.getQueries().filter((x) => x !== q);
    const next = [q, ...prev].slice(0, MAX);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      /* quota / private mode */
    }
  }

  getQueries(): string[] {
    try {
      const s = localStorage.getItem(LS_KEY);
      if (!s) return [];
      const parsed = JSON.parse(s) as unknown;
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }
}
