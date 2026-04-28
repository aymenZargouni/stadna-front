import { Component, OnDestroy, OnInit } from '@angular/core';
import { forkJoin, Subscription } from 'rxjs';
import { ProductService } from './store-services/product.service';
import { Product } from './store-models/product.model';
import { WishlistService } from './store-services/Wishlist.service';
import { CartService } from './store-services/cart.service';
import { CartAddFeedbackService } from '../../../shared/services/cart-add-feedback.service';
import { StoreSearchHistoryService } from '../../../shared/services/store-search-history.service';
import { OrderService } from './store-services/order.service';
import type { StoreOrder } from './store-models/order.model';
import { AuthService } from '../../../auth/services/auth.service';
import { canPurchase, stockUi, type StockUi } from '../../../shared/utils/store-stock';
import type { RecommendedProduct } from './store-models/recommended-product.model';
import { RecommendationApiService } from './store-services/recommendation-api.service';
import { ProductViewHistoryService } from './store-services/product-view-history.service';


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
  /** Filters by product name / description (store search). */
  searchQuery = '';

  // ✅ wishlist state
  wishlistedIds = new Set<number>();

  /** Backend ML recommendation output. */
  recoPicks: RecommendedProduct[] = [];
  recoLoading = false;
  recentOrders: StoreOrder[] = [];

  /**
   * True when there is enough store signal to show the ML strip (orders, wishlist, viewed/search hints).
   * Never inferred from recommendation results alone.
   */
  hasShopProfile = false;
  /** Total non-cart orders from API — used to hide history for brand-new shoppers. */
  orderCount = 0;

  private sessionSub?: Subscription;

  constructor(
    private productService: ProductService,
    private wishlistService: WishlistService,
    readonly cartService: CartService,
    private cartFeedback: CartAddFeedbackService,
    private authService: AuthService,
    private searchHistory: StoreSearchHistoryService,
    private orderService: OrderService,
    private recommendationApi: RecommendationApiService,
    private productViewHistoryService: ProductViewHistoryService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
    this.sessionSub = this.authService.session$.subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.loadWishlist();
        this.wishlistService.updateCount();
        this.cartService.refreshCount();
        if (this.products.length > 0) {
          this.loadPersonalization();
        }
      } else {
        this.wishlistedIds = new Set();
        this.wishlistService.clearCount();
        this.cartService.clearCount();
        this.recoPicks = [];
        this.recentOrders = [];
        this.hasShopProfile = false;
        this.orderCount = 0;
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
        if (this.authService.isAuthenticated) {
          this.loadPersonalization();
        } else {
          this.recoPicks = [];
          this.hasShopProfile = false;
          this.orderCount = 0;
        }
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
          if (this.products.length > 0) {
            this.loadPersonalization();
          }
        },
        error: () => this.loadWishlist()
      });
    } else {
      this.wishlistService.add(id).subscribe({
        next: () => {
          this.wishlistedIds.add(id);
          this.wishlistedIds = new Set(this.wishlistedIds);
          this.wishlistService.updateCount();
          if (this.products.length > 0) {
            this.loadPersonalization();
          }
        },
        error: () => this.loadWishlist()
      });
    }
  }

  showWishlistOnly = false;

  private normalizeText(v: string): string {
    return (v || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** True if all chars in `needle` appear in order in `haystack` (e.g. "brca" matches "barca"). */
  private isSubsequence(needle: string, haystack: string): boolean {
    if (!needle) return true;
    let i = 0;
    for (let j = 0; j < haystack.length && i < needle.length; j++) {
      if (needle[i] === haystack[j]) i++;
    }
    return i === needle.length;
  }

  /**
   * True if every query token appears as a real word in `blob` (not as a substring of
   * e.g. "football" for token "ball"), so store search matches intent more tightly.
   */
  private blobMatchesQueryAsWords(blob: string, q: string): boolean {
    const tokens = q.split(' ').filter((t) => t.length >= 2);
    if (tokens.length === 0) {
      return true;
    }
    return tokens.every((token) => {
      const esc = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`);
      return re.test(blob);
    });
  }

  private smartMatch(product: Product, query: string): boolean {
    const q = this.normalizeText(query);
    if (!q) return true;

    const blob = this.normalizeText(
      `${product.name || ''} ${product.description || ''} ${product.category?.name || ''}`
    );
    if (!blob) return false;

    if (this.blobMatchesQueryAsWords(blob, q)) {
      return true;
    }

    const words = blob.split(' ').filter(Boolean);
    const qTokens = q.split(' ').filter(Boolean);
    if (qTokens.length === 0) return true;

    // Fuzzy / typo: prefix or subsequence on words — no raw substring (avoids "ball" ⊂ "football")
    return qTokens.every((token) =>
      words.some(
        (w) =>
          w.startsWith(token) ||
          this.isSubsequence(token, w)
      )
    );
  }

  private editDistance(a: string, b: string): number {
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }
    return dp[m][n];
  }

  private filterBySearchQuery(list: Product[]): Product[] {
    const q = this.searchQuery.trim();
    if (!q) return list;
    return list.filter((p) => this.smartMatch(p, q));
  }

  get suggestedSearchTerm(): string | null {
    const raw = this.searchQuery.trim();
    if (!raw || this.displayedProducts.length > 0) return null;
    const q = this.normalizeText(raw);
    if (!q) return null;

    const candidates = Array.from(
      new Set(
        this.products
          .map((p) => (p.name || '').trim())
          .filter((n): n is string => n.length > 0)
      )
    );
    if (candidates.length === 0) return null;

    let best: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
      const norm = this.normalizeText(candidate);
      if (!norm) continue;
      const score = this.editDistance(q, norm);
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    // Keep suggestion conservative to avoid noisy proposals.
    const threshold = Math.max(2, Math.floor(q.length * 0.45));
    return best && bestScore <= threshold ? best : null;
  }

  applySuggestedSearch(term: string): void {
    this.searchQuery = term;
    this.commitSearch();
  }

  get displayedProducts(): Product[] {
    let list = this.filterBySearchQuery(this.filteredProducts);
    if (this.showWishlistOnly) {
      list = list.filter((p) => this.isWishlisted(p.id!));
    }
    return list;
  }

  /** Persists query signal and refreshes ML recommendations. */
  commitSearch(): void {
    this.searchHistory.record(this.searchQuery);
    if (this.authService.isAuthenticated && this.products.length > 0) {
      this.loadPersonalization();
    }
  }

  /**
   * Product IDs sent to the recommender: detail views (local) plus products matching the active
   * or most recent search so search affects hybrid scores without a separate API field.
   */
  private buildViewedForRecommendations(): number[] {
    const ids = new Set<number>(this.productViewHistoryService.getViewedProductIds());
    const qTrim = this.searchQuery.trim();
    const addProducts = (list: Product[]) => {
      for (const p of list) {
        const id = p.id;
        if (id != null && Number.isFinite(id) && id > 0) {
          ids.add(Math.trunc(id));
        }
        if (ids.size >= 48) {
          return;
        }
      }
    };
    if (qTrim) {
      addProducts(this.filterBySearchQuery(this.filteredProducts));
    } else {
      const past = this.searchHistory.getQueries();
      if (past.length > 0 && this.products.length > 0) {
        const last = past[0];
        const matched = this.products.filter((p) => this.smartMatch(p, last));
        addProducts(matched);
      }
    }
    return [...ids];
  }

  loadPersonalization(): void {
    if (!this.authService.isAuthenticated || this.products.length === 0) {
      return;
    }
    const userId = Number(this.authService.session?.userId);
    if (!Number.isFinite(userId) || userId <= 0) {
      this.recoPicks = [];
      this.recoLoading = false;
      return;
    }

    const viewedForReco = this.buildViewedForRecommendations();

    this.recoLoading = true;
    forkJoin({
      orders: this.orderService.getMine(),
      wishlist: this.wishlistService.getWishlist(),
      cart: this.cartService.getCart(),
      recommendations: this.recommendationApi.getForUser(
        userId,
        viewedForReco,
        8,
        this.searchQuery.trim() || undefined
      )
    }).subscribe({
      next: ({ orders, wishlist, cart, recommendations }) => {
        const o = orders ?? [];
        const w = wishlist ?? [];
        const cartLines = cart?.orderItems?.length ?? 0;

        this.orderCount = o.length;
        this.recentOrders = o.slice(0, 3);
        const raw = recommendations ?? [];
        // Preserve API ranking; if scores are present, enforce descending tie-break (defense in depth).
        this.recoPicks = [...raw].sort(
          (a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0)
        );
        this.hasShopProfile =
          o.length > 0 || w.length > 0 || viewedForReco.length > 0 || cartLines > 0;
        this.recoLoading = false;
      },
      error: () => {
        this.recentOrders = [];
        this.recoPicks = [];
        this.hasShopProfile = false;
        this.orderCount = 0;
        this.recoLoading = false;
      }
    });
  }

  /** Show the personalized strip only if something is visible (avoids empty gap for new users). */
  get showPersonalizedArea(): boolean {
    if (!this.isLoggedIn) {
      return false;
    }
    const hasHistory = this.orderCount > 0;
    const hasPicks =
      this.hasShopProfile && (this.recoLoading || this.recoPicks.length > 0);
    return hasHistory || hasPicks;
  }

  orderStatusLabel(s?: string): string {
    if (!s) return '—';
    const map: Record<string, string> = {
      PLACED: 'Received',
      CONFIRMED: 'Confirmed',
      PREPARING: 'Preparing',
      DELIVERED: 'Delivered',
      CANCELLED: 'Cancelled'
    };
    return map[s] ?? s;
  }

  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated;
  }

  addToCart(product: Product, event: Event): void {
    event.stopPropagation();
    if (!this.authService.isAuthenticated || product.id == null || !canPurchase(product)) return;
    this.cartService.addItem(product.id, 1).subscribe({
      next: () => {
        this.cartFeedback.show({
          productName: product.name ?? 'Item',
          quantity: 1
        });
        if (this.products.length > 0) {
          this.loadPersonalization();
        }
      }
    });
  }

  getStock(product: Product): StockUi {
    return stockUi(product);
  }

  canBuy(product: Product): boolean {
    return canPurchase(product);
  }

}
