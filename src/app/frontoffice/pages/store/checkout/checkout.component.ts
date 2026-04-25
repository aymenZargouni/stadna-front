import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../../auth/services/auth.service';
import { CartService, type PaymentMethod } from '../store-services/cart.service';
import type { OrderItemLine, StoreOrder } from '../store-models/order.model';
import type { Product } from '../store-models/product.model';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent implements OnInit, OnDestroy {
  cart: StoreOrder | null = null;
  loading = false;
  checkoutSuccess = false;
  checkoutError = '';

  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    shippingAddress: ['', [Validators.required, Validators.minLength(6)]],
    recipientName: ['', [Validators.required, Validators.minLength(2)]],
    recipientPhone: ['', [Validators.pattern(/^[0-9+\s-]{6,20}$/)]],
    paymentMethod: ['CASH' as PaymentMethod, [Validators.required]]
  });

  paymentInit: { provider: string; state: string; redirectUrl?: string | null } | null = null;

  private sessionSub?: Subscription;

  constructor(
    readonly authService: AuthService,
    private readonly cartService: CartService
  ) {}

  ngOnInit(): void {
    this.sessionSub = this.authService.session$.subscribe(() => {
      if (this.authService.isAuthenticated) {
        this.load();
      } else {
        this.cart = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.sessionSub?.unsubscribe();
  }

  load(): void {
    if (!this.authService.isAuthenticated) return;
    this.loading = true;
    this.checkoutSuccess = false;
    this.checkoutError = '';
    this.paymentInit = null;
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

  commander(): void {
    if ((this.cart?.orderItems?.length ?? 0) === 0) {
      this.checkoutError = 'Your cart is empty.';
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.checkoutError = 'Please fix the form errors.';
      return;
    }

    this.checkoutError = '';
    this.cartService
      .checkout({
        shippingAddress: this.form.value.shippingAddress!.trim(),
        recipientName: this.form.value.recipientName!.trim(),
        recipientPhone: (this.form.value.recipientPhone || '').trim(),
        paymentMethod: (this.form.value.paymentMethod || 'CASH') as any
      })
      .subscribe({
        next: (res) => {
          this.checkoutSuccess = true;
          this.paymentInit = res.payment
            ? { provider: res.payment.provider, state: res.payment.state, redirectUrl: res.payment.redirectUrl }
            : null;

          this.form.reset({
            shippingAddress: '',
            recipientName: '',
            recipientPhone: '',
            paymentMethod: 'CASH' as PaymentMethod
          });
          this.cartService.refreshCount();
          this.load();

          const redirectUrl = res.payment?.redirectUrl;
          if (redirectUrl) {
            window.location.href = redirectUrl;
          }
        },
        error: (err) => {
          const msg = err?.error?.message ?? err?.message ?? 'Checkout failed.';
          this.checkoutError = typeof msg === 'string' ? msg : 'Checkout failed.';
        }
      });
  }
}

