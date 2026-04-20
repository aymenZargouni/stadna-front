import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderService } from '../store-services/order.service';
import {
  FULFILLMENT_SEQUENCE,
  type OrderStatus,
  type StoreOrder
} from '../store-models/order.model';

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.css'
})
export class MyOrdersComponent implements OnInit {
  private readonly ordersApi = inject(OrderService);

  orders: StoreOrder[] = [];
  loading = false;
  error = '';

  readonly steps = FULFILLMENT_SEQUENCE;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.ordersApi.getMine().subscribe({
      next: (data) => {
        this.orders = data ?? [];
        this.loading = false;
      },
      error: () => {
        this.error = 'Sign in required or orders could not be loaded.';
        this.loading = false;
      }
    });
  }

  stepLabel(s: OrderStatus | string): string {
    const map: Record<string, string> = {
      PLACED: 'Order received',
      CONFIRMED: 'Confirmed',
      PREPARING: 'Being prepared',
      DELIVERED: 'Delivered'
    };
    const key = String(s ?? '');
    return map[key] ?? key.replace(/_/g, ' ');
  }

  stepIndex(status?: OrderStatus): number {
    if (!status || status === 'CANCELLED' || status === 'CART') return -1;
    const i = FULFILLMENT_SEQUENCE.indexOf(status as (typeof FULFILLMENT_SEQUENCE)[number]);
    return i;
  }

  isDone(order: StoreOrder, step: OrderStatus): boolean {
    const cur = this.stepIndex(order.status);
    const si = FULFILLMENT_SEQUENCE.indexOf(step as (typeof FULFILLMENT_SEQUENCE)[number]);
    if (cur < 0) return false;
    return si <= cur;
  }

  isCurrent(order: StoreOrder, step: OrderStatus): boolean {
    return order.status === step;
  }

  /** Badge text — avoids raw enum names where we have a nicer label. */
  statusBadge(order: StoreOrder): string {
    const s = order.status;
    if (s === 'CANCELLED') return 'Cancelled';
    if (!s) return '—';
    return this.stepLabel(s);
  }
}
