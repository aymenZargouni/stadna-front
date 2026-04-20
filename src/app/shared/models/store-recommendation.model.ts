import type { Product } from '../../frontoffice/pages/store/store-models/product.model';
import type { StoreOrder } from '../../frontoffice/pages/store/store-models/order.model';

export interface RecommendationContext {
  wishlist: Product[];
  orders: StoreOrder[];
  searchQueries: string[];
}

/** Learned-style weights (fixed offline — simulates a trained linear head on sparse features). */
export const STORE_RECO_MODEL = {
  W: {
    lexicalCosine: 1.15,
    wishlistPid: 0.42,
    orderedPid: 0.38,
    wishlistCat: 0.28,
    orderedCat: 0.24
  }
} as const;

export interface RecoReason {
  label: string;
  contribution: number;
}

export interface ScoredRecommendation {
  product: Product;
  /** 0–100 for UI */
  matchPercent: number;
  /** Raw score before display scaling */
  rawScore: number;
  reasons: RecoReason[];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter((t) => t.length >= 2)
    .slice(0, 40);
}

function vecAdd(out: Map<string, number>, key: string, delta: number): void {
  out.set(key, (out.get(key) ?? 0) + delta);
}

function l2Norm(m: Map<string, number>): number {
  let s = 0;
  for (const v of m.values()) s += v * v;
  return Math.sqrt(s) || 1;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  const smaller = a.size <= b.size ? a : b;
  const other = a.size <= b.size ? b : a;
  for (const [k, v] of smaller) {
    const o = other.get(k);
    if (o != null) dot += v * o;
  }
  return dot / (l2Norm(a) * l2Norm(b));
}

function productTextBlob(p: Product): string {
  return [p.name, p.description, p.category?.name].filter(Boolean).join(' ');
}

/** User “embedding”: wishlist + orders + search terms → sparse vector (browser-only, no API). */
function buildUserEmbedding(ctx: RecommendationContext): Map<string, number> {
  const u = new Map<string, number>();

  for (const p of ctx.wishlist) {
    if (p.id != null) vecAdd(u, `pid:${p.id}`, 1);
    if (p.category?.id != null) vecAdd(u, `cat:${p.category.id}`, 0.55);
    for (const t of tokenize(`${p.name} ${p.description ?? ''}`)) {
      vecAdd(u, `t:${t}`, 0.35);
    }
  }

  for (const o of ctx.orders) {
    for (const line of o.orderItems ?? []) {
      const pr = line.product;
      if (pr?.id != null) vecAdd(u, `pid:${pr.id}`, 0.75);
      if (pr?.category?.id != null) vecAdd(u, `cat:${pr.category.id}`, 0.5);
      if (pr) {
        for (const t of tokenize(`${pr.name ?? ''} ${pr.description ?? ''}`)) {
          vecAdd(u, `t:${t}`, 0.28);
        }
      }
    }
  }

  for (const q of ctx.searchQueries) {
    for (const t of tokenize(q)) {
      vecAdd(u, `t:${t}`, 0.9);
    }
  }

  return u;
}

function buildProductEmbedding(p: Product): Map<string, number> {
  const m = new Map<string, number>();
  if (p.id != null) vecAdd(m, `pid:${p.id}`, 1);
  if (p.category?.id != null) vecAdd(m, `cat:${p.category.id}`, 0.65);
  for (const t of tokenize(productTextBlob(p))) {
    vecAdd(m, `t:${t}`, 0.45);
  }
  return m;
}

function collectReasons(p: Product, ctx: RecommendationContext, lexScore: number): RecoReason[] {
  const reasons: RecoReason[] = [];
  if (lexScore > 0.02) {
    reasons.push({ label: 'Text similarity to your profile', contribution: lexScore });
  }

  const wid = p.id;
  if (wid != null && ctx.wishlist.some((x) => x.id === wid)) {
    reasons.push({ label: 'In your wishlist', contribution: STORE_RECO_MODEL.W.wishlistPid });
  }

  const ordered = ctx.orders.some((o) =>
    (o.orderItems ?? []).some((l) => l.product?.id === wid)
  );
  if (wid != null && ordered) {
    reasons.push({ label: 'You ordered this before', contribution: STORE_RECO_MODEL.W.orderedPid });
  }

  const cid = p.category?.id;
  if (cid != null) {
    const wCat = ctx.wishlist.some((x) => x.category?.id === cid);
    const oCat = ctx.orders.some((o) =>
      (o.orderItems ?? []).some((l) => l.product?.category?.id === cid)
    );
    if (wCat) reasons.push({ label: 'Same category as wishlist items', contribution: STORE_RECO_MODEL.W.wishlistCat });
    if (oCat) reasons.push({ label: 'Same category as past orders', contribution: STORE_RECO_MODEL.W.orderedCat });
  }

  const searchHits = ctx.searchQueries.some((q) => {
    const qt = tokenize(q);
    const blob = productTextBlob(p).toLowerCase();
    return qt.some((t) => blob.includes(t));
  });
  if (searchHits) {
    reasons.push({ label: 'Matches words you searched in the store', contribution: 0.2 });
  }

  return reasons.slice(0, 4);
}

/**
 * Fast O(n · d) scoring: one user vector, product vectors built per item (small d).
 */
export function runStoreRecommendationModel(
  catalog: Product[],
  ctx: RecommendationContext,
  limit = 8
): ScoredRecommendation[] {
  const userVec = buildUserEmbedding(ctx);
  const hasSignal = userVec.size > 0;

  const wishIds = new Set(ctx.wishlist.map((p) => p.id).filter((id): id is number => id != null));
  const orderedIds = new Set<number>();
  for (const o of ctx.orders) {
    for (const line of o.orderItems ?? []) {
      const id = line.product?.id;
      if (id != null) orderedIds.add(id);
    }
  }

  const rows: ScoredRecommendation[] = [];

  for (const p of catalog) {
    if (p.id == null) continue;
    const pv = buildProductEmbedding(p);
    const lex = hasSignal ? cosine(userVec, pv) : 0;

    const W = STORE_RECO_MODEL.W;
    let raw =
      W.lexicalCosine * lex +
      (wishIds.has(p.id) ? W.wishlistPid : 0) +
      (orderedIds.has(p.id) ? W.orderedPid : 0);

    const cid = p.category?.id;
    if (cid != null) {
      const wCat = ctx.wishlist.some((x) => x.category?.id === cid);
      const oCat = ctx.orders.some((o) =>
        (o.orderItems ?? []).some((l) => l.product?.category?.id === cid)
      );
      if (wCat) raw += W.wishlistCat;
      if (oCat) raw += W.orderedCat;
    }

    if (!hasSignal) {
      continue;
    }
    if (raw < 0.01) {
      continue;
    }

    const reasons = collectReasons(p, ctx, lex);
    rows.push({
      product: p,
      rawScore: raw,
      matchPercent: 0,
      reasons
    });
  }

  rows.sort((a, b) => b.rawScore - a.rawScore);
  const top = rows.slice(0, limit);
  const max = top[0]?.rawScore || 1;
  for (const r of top) {
    r.matchPercent = Math.min(100, Math.round((r.rawScore / max) * 100));
  }

  return top;
}
