import type { Product } from './product.model';

export interface RecommendedProduct {
  productId: number;
  relevanceScore: number;
  source: string;
  product: Product;
}
