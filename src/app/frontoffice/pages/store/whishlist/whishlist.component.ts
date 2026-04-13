import { Component, OnInit } from '@angular/core';
import { WishlistService } from '../store-services/Wishlist.service';
import { CartService } from '../store-services/cart.service';
import { CartAddFeedbackService } from '../../../../shared/services/cart-add-feedback.service';
import { Product } from '../store-models/product.model';
import { AuthService } from '../../../../auth/services/auth.service';
import { canPurchase } from '../../../../shared/utils/store-stock';

@Component({
  selector: 'app-whishlist',
  templateUrl: './whishlist.component.html',
  styleUrl: './whishlist.component.css'
})
export class WishlistComponent implements OnInit {
  products: Product[] = [];
  loading = false;
  /** Not logged in — avoid calling protected API */
  loginRequired = false;

  constructor(
    private wishlistService: WishlistService,
    private cartService: CartService,
    private cartFeedback: CartAddFeedbackService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated) {
      this.loginRequired = true;
      this.loading = false;
      return;
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.wishlistService.getWishlist().subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.products = [];
      }
    });
  }

  remove(productId: number): void {
    this.wishlistService.remove(productId).subscribe(() => {
      this.products = this.products.filter(p => p.id !== productId);
      this.wishlistService.updateCount();
    });
  }

  getFirstImage(product: Product): string {
    if (product.imageUrls && product.imageUrls.length > 0) return product.imageUrls[0];
    return product.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image';
  }

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=No+Image';
  }

  addToCart(product: Product, ev: Event): void {
    ev.stopPropagation();
    if (!this.authService.isAuthenticated || product.id == null || !canPurchase(product)) return;
    this.cartService.addItem(product.id, 1).subscribe({
      next: () =>
        this.cartFeedback.show({
          productName: product.name ?? 'Item',
          quantity: 1
        })
    });
  }

  canBuy(product: Product): boolean {
    return canPurchase(product);
  }
}

