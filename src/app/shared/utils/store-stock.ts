import type { Product } from '../../frontoffice/pages/store/store-models/product.model';

/** Matches backend low-stock threshold for admin alerts */
export const LOW_STOCK_THRESHOLD = 5;

export type StockUiKind = 'out' | 'urgent' | 'low' | 'ok';

export interface StockUi {
  kind: StockUiKind;
  /** Short badge label on cards */
  badge: string;
  /** Longer line for product detail */
  detail: string;
  badgeClass: string;
}

/**
 * Smarter stock copy for shoppers: sold out vs urgent (1–2) vs low (3–5) vs OK.
 */
export function stockUi(product: Pick<Product, 'available' | 'nbInStore'>): StockUi {
  const n = product.nbInStore ?? 0;
  if (!product.available || n <= 0) {
    return {
      kind: 'out',
      badge: 'Sold out',
      detail: 'This item is currently unavailable. Restock may be on the way.',
      badgeClass: 'bg-rose-600 text-white ring-1 ring-rose-400/40'
    };
  }
  if (n <= 2) {
    return {
      kind: 'urgent',
      badge: n === 1 ? 'Only 1 left' : 'Only 2 left',
      detail: `Hurry — only ${n} left in stock.`,
      badgeClass: 'bg-orange-500 text-white ring-1 ring-orange-300/40'
    };
  }
  if (n <= LOW_STOCK_THRESHOLD) {
    return {
      kind: 'low',
      badge: `${n} left`,
      detail: `Low stock: ${n} units left (reorder zone ≤ ${LOW_STOCK_THRESHOLD}).`,
      badgeClass: 'bg-amber-400 text-slate-950 ring-1 ring-amber-300/50'
    };
  }
  return {
    kind: 'ok',
    badge: 'In stock',
    detail: `${n} in stock.`,
    badgeClass: 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/25'
  };
}

export function canPurchase(product: Pick<Product, 'available' | 'nbInStore'>): boolean {
  const n = product.nbInStore ?? 0;
  return product.available && n > 0;
}
