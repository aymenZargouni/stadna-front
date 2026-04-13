import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProductService } from './store-services/product.service';
import { Product } from './store-models/product.model';
import { WishlistService } from './store-services/Wishlist.service';
import { CartService } from './store-services/cart.service';
import { CartAddFeedbackService } from '../../../shared/services/cart-add-feedback.service';
import { AuthService } from '../../../auth/services/auth.service';
import { canPurchase, stockUi, type StockUi } from '../../../shared/utils/store-stock';


@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrl: './store.component.css'
})
export class StoreComponent implements OnInit, OnDestroy {

  products: Product[] = [];
  filteredProducts: Product[] = [];
  selectedCategory = 'All';
  loading = false;
  error = '';
  categories: string[] = [];

  // ✅ wishlist state
  wishlistedIds = new Set<number>();

  private sessionSub?: Subscription;

  constructor(
    private productService: ProductService,
    private wishlistService: WishlistService,
    readonly cartService: CartService,
    private cartFeedback: CartAddFeedbackService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
    this.sessionSub = this.authService.session$.subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.loadWishlist();
        this.wishlistService.updateCount();
        this.cartService.refreshCount();
      } else {
        this.wishlistedIds = new Set();
        this.wishlistService.clearCount();
        this.cartService.clearCount();
      }
    });
  }

  ngOnDestroy(): void {
    this.sessionSub?.unsubscribe();
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getCatalog().subscribe({
      next: (data) => {
        this.products = data;
        this.filteredProducts = data;
        this.updateCategories();
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load products.';
        this.loading = false;
      }
    });
  }

  updateCategories(): void {
    const uniqueCategories = [
      ...new Set(
        this.products
          .map(p => p.category?.name)
          .filter((name): name is string => !!name)
      )
    ];
    this.categories = uniqueCategories;
  }

  filterBy(category: string): void {
    this.selectedCategory = category;
    this.filteredProducts = category === 'All'
      ? this.products
      : this.products.filter(p => p.category?.name === category);
  }

  getCategoryCount(cat: string): number {
    if (cat === 'All') return this.products.length;
    return this.products.filter(p => p.category?.name === cat).length;
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'https://via.placeholder.com/400x300?text=No+Image';
  }

  getFirstImage(product: Product): string {
    if (product.imageUrls && product.imageUrls.length > 0) {
      return product.imageUrls[0];
    }
    return product.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image';
  }

  // ✅ load which products are already wishlisted
  loadWishlist(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (products) => {
        this.wishlistedIds = new Set(products.map((p) => p.id!).filter((id) => id != null));
      },
      error: () => {
        this.wishlistedIds = new Set();
      }
    });
  }

  // ✅ check if a product is wishlisted
  isWishlisted(productId: number): boolean {
    return this.wishlistedIds.has(productId);
  }

  // ✅ toggle wishlist on heart click
 toggleWishlist(product: Product, event: Event): void {
  event.stopPropagation();

  if (!this.authService.isAuthenticated) {
    alert('Please log in to add items to your wishlist ❤️');
    return;
  }

  const id = product.id;
  if (id == null) return;

  if (this.isWishlisted(id)) {
    this.wishlistService.remove(id).subscribe({
      next: () => {
        this.wishlistedIds.delete(id);
        this.wishlistedIds = new Set(this.wishlistedIds);
        this.wishlistService.updateCount();
      },
      error: () => this.loadWishlist()
    });
  } else {
    this.wishlistService.add(id).subscribe({
      next: () => {
        this.wishlistedIds.add(id);
        this.wishlistedIds = new Set(this.wishlistedIds);
        this.wishlistService.updateCount();
      },
      error: () => this.loadWishlist()
    });
  }
}
  
showWishlistOnly = false;
get displayedProducts() {
  if (this.showWishlistOnly) {
    return this.filteredProducts.filter(p => this.isWishlisted(p.id!));
  }
  return this.filteredProducts;
}
get isLoggedIn(): boolean {
  return this.authService.isAuthenticated;
}

  addToCart(product: Product, event: Event): void {
    event.stopPropagation();
    if (!this.authService.isAuthenticated || product.id == null || !canPurchase(product)) return;
    this.cartService.addItem(product.id, 1).subscribe({
      next: () =>
        this.cartFeedback.show({
          productName: product.name ?? 'Item',
          quantity: 1
        })
    });
  }

  getStock(product: Product): StockUi {
    return stockUi(product);
  }

  canBuy(product: Product): boolean {
    return canPurchase(product);
  }

}