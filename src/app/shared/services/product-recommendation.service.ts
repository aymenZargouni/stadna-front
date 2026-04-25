import { Injectable } from '@angular/core';
import type { Product } from '../../frontoffice/pages/store/store-models/product.model';
import type { RecommendationContext } from '../models/store-recommendation.model';
import {
  runStoreRecommendationModel,
  type ScoredRecommendation
} from '../models/store-recommendation.model';

export type { RecommendationContext, ScoredRecommendation };

@Injectable({ providedIn: 'root' })
export class ProductRecommendationService {
  /** Sparse embedding + offline “trained” weights — runs entirely in the browser. */
  recommendScored(catalog: Product[], ctx: RecommendationContext, limit = 8): ScoredRecommendation[] {
    return runStoreRecommendationModel(catalog, ctx, limit);
  }

  /** Back-compat: products only. */
  recommend(catalog: Product[], ctx: RecommendationContext, limit = 8): Product[] {
    return this.recommendScored(catalog, ctx, limit).map((r) => r.product);
  }
}
