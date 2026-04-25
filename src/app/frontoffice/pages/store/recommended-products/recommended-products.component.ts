import { Component, Input } from '@angular/core';
import type { RecommendedProduct } from '../store-models/recommended-product.model';

@Component({
  selector: 'app-recommended-products',
  templateUrl: './recommended-products.component.html'
})
export class RecommendedProductsComponent {
  @Input() items: RecommendedProduct[] = [];
  @Input() loading = false;

  scorePercent(item: RecommendedProduct): number {
    const score = item.relevanceScore ?? 0;
    return Math.max(0, Math.min(100, Math.round(score * 100)));
  }

  trackByProductId = (_: number, item: RecommendedProduct): number => item.productId;
}
