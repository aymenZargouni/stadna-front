import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../store-services/product.service';
import { CartService } from '../store-services/cart.service';
import { CartAddFeedbackService } from '../../../../shared/services/cart-add-feedback.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Product } from '../store-models/product.model';
import { canPurchase, stockUi, type StockUi } from '../../../../shared/utils/store-stock';
import { ProductViewHistoryService } from '../store-services/product-view-history.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent implements OnInit {
  product: Product | null = null;
  loading = true;
  error = '';
  qty = 1;
  activeImageIndex = 0;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly productService: ProductService,
    private readonly cartService: CartService,
    private readonly cartFeedback: CartAddFeedbackService,
    readonly authService: AuthService,
    private readonly productViewHistoryService: ProductViewHistoryService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      void this.router.navigate(['/store']);
      return;
    }
    const pid = Number(id);
    if (Number.isNaN(pid)) {
      void this.router.navigate(['/store']);
      return;
    }
    this.productService.getById(pid).subscribe({
      next: (p) => {
        if (!p) {
          this.error = 'Product not found.';
          this.loading = false;
          return;
        }
        if (!p.available) {
          this.error = 'This product is no longer available.';
          this.product = null;
          this.loading = false;
          return;
        }
        this.product = p;
        if (p.id != null) {
          this.productViewHistoryService.record(p.id);
        }
        this.loading = false;
        this.qty = 1;
      },
      error: () => {
        this.error = 'Product not found.';
        this.loading = false;
      }
    });
  }

  get images(): string[] {
    const p = this.product;
    if (!p) return [];
    if (p.imageUrls && p.imageUrls.length > 0) return p.imageUrls;
    if (p.imageUrl) return [p.imageUrl];
    return ['https://via.placeholder.com/800x600?text=No+Image'];
  }

  setActiveImage(i: number): void {
    this.activeImageIndex = i;
  }

  onImgError(ev: Event): void {
    (ev.target as HTMLImageElement).src = 'https://via.placeholder.com/800x600?text=No+Image';
  }

  maxQty(): number {
    if (!this.product || !canPurchase(this.product)) return 0;
    const n = this.product.nbInStore ?? 0;
    return n > 0 ? n : 0;
  }

  getStock(): StockUi | null {
    return this.product ? stockUi(this.product) : null;
  }

  addToCart(): void {
    if (!this.product?.id || !this.authService.isAuthenticated || !canPurchase(this.product)) return;
    const max = this.maxQty();
    if (max < 1) return;
    const q = Math.min(Math.max(1, this.qty), max);
    this.cartService.addItem(this.product.id, q).subscribe({
      next: () =>
        this.cartFeedback.show({
          productName: this.product?.name ?? 'Item',
          quantity: q
        }),
      error: () => {}
    });
  }
}
