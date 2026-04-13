import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CartService } from '../store-services/cart.service';
import { AuthService } from '../../../../auth/services/auth.service';
import type { OrderItemLine, StoreOrder } from '../store-models/order.model';
import type { Product } from '../store-models/product.model';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class CartComponent implements OnInit, OnDestroy {
  cart: StoreOrder | null = null;
  loading = false;

  private sessionSub?: Subscription;

  constructor(
    readonly authService: AuthService,
    private readonly cartService: CartService
  ) {}

  ngOnInit(): void {
    this.sessionSub = this.authService.session$.subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.load();
        this.cartService.refreshCount();
      } else {
        this.cart = null;
        this.cartService.clearCount();
      }
    });
  }

  ngOnDestroy(): void {
    this.sessionSub?.unsubscribe();
  }

  load(): void {
    if (!this.authService.isAuthenticated) return;
    this.loading = true;
    this.cartService.getCart().subscribe({
      next: (c) => {
        this.cart = c;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.cart = null;
      }
    });
  }

  lineProductId(line: OrderItemLine): number | undefined {
    return line.product?.id;
  }

  thumb(p: Product | undefined): string {
    if (!p) return 'https://via.placeholder.com/120?text=—';
    if (p.imageUrls && p.imageUrls.length > 0) return p.imageUrls[0];
    return p.imageUrl || 'https://via.placeholder.com/120?text=—';
  }

  lineTotal(line: OrderItemLine): number {
    const pr = line.priceAtOrder ?? 0;
    const q = line.quantity ?? 0;
    return pr * q;
  }

  changeQty(line: OrderItemLine, next: number): void {
    const pid = this.lineProductId(line);
    if (pid == null) return;
    if (next < 1) {
      this.removeLine(line);
      return;
    }
    const max = line.product?.nbInStore ?? 999;
    const clamped = Math.min(next, max);
    this.cartService.updateQuantity(pid, clamped).subscribe({
      next: (c) => (this.cart = c),
      error: () => this.load()
    });
  }

  removeLine(line: OrderItemLine): void {
    const pid = this.lineProductId(line);
    if (pid == null) return;
    this.cartService.removeItem(pid).subscribe({
      next: (c) => (this.cart = c),
      error: () => this.load()
    });
  }
}
