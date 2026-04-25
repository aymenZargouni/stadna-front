import { Component, OnInit } from '@angular/core';
import { OrderService } from '../../../../frontoffice/pages/store/store-services/order.service';
import type { OrderStatus, StoreOrder } from '../../../../frontoffice/pages/store/store-models/order.model';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css'
})
export class AdminOrdersComponent implements OnInit {
  orders: StoreOrder[] = [];
  loading = false;
  error = '';
  /** Hide open shopping carts from the main table */
  hideCartRows = true;

  readonly allStatuses: OrderStatus[] = [
    'CART',
    'PLACED',
    'CONFIRMED',
    'PREPARING',
    'DELIVERED',
    'CANCELLED'
  ];

  statusOptionsFor(o: StoreOrder): OrderStatus[] {
    if (o.status === 'CART') {
      return ['CART', 'PLACED', 'CANCELLED'];
    }
    return this.allStatuses.filter((s) => s !== 'CART');
  }

  constructor(private readonly orderService: OrderService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.orderService.getAll().subscribe({
      next: (data) => {
        this.orders = data ?? [];
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load orders.';
        this.loading = false;
      }
    });
  }

  get visibleOrders(): StoreOrder[] {
    if (!this.hideCartRows) return this.orders;
    return this.orders.filter((o) => o.status !== 'CART');
  }

  lineSummary(o: StoreOrder): string {
    const lines = o.orderItems ?? [];
    if (lines.length === 0) return '—';
    return lines
      .map((l) => `${l.quantity ?? 0}× ${l.productName ?? l.product?.name ?? 'Item'}`)
      .join(' · ');
  }

  deletingId: number | null = null;

  confirmDelete(o: StoreOrder): void {
    const id = o.id;
    if (id == null) return;
    const label = `#${id}${o.status ? ' (' + o.status + ')' : ''}`;
    if (!confirm(`Delete order ${label} permanently? This cannot be undone.`)) {
      return;
    }
    this.error = '';
    this.deletingId = id;
    this.orderService.delete(id).subscribe({
      next: () => {
        this.orders = this.orders.filter((x) => x.id !== id);
        this.deletingId = null;
      },
      error: () => {
        this.deletingId = null;
        this.error = `Could not delete order #${id}. Are you logged in as admin?`;
      }
    });
  }

  onStatusChange(o: StoreOrder, ev: Event): void {
    const sel = ev.target as HTMLSelectElement;
    const next = sel.value as OrderStatus;
    const id = o.id;
    const prev = o.status ?? 'CART';
    if (id == null || next === prev) return;

    this.orderService.updateStatus(id, next).subscribe({
      next: (updated) => {
        const idx = this.orders.findIndex((x) => x.id === id);
        if (idx >= 0) this.orders[idx] = updated;
        this.orders = [...this.orders];
      },
      error: () => {
        sel.value = prev;
        this.error = `Invalid transition or permission denied for order #${id}.`;
      }
    });
  }

  statusClass(s?: OrderStatus): string {
    const base = 'rounded-full px-2 py-0.5 text-xs font-medium ring-1';
    switch (s) {
      case 'PLACED':
        return `${base} bg-amber-500/20 text-amber-100 ring-amber-400/35`;
      case 'CONFIRMED':
      case 'PREPARING':
        return `${base} bg-sky-500/20 text-sky-100 ring-sky-400/35`;
      case 'DELIVERED':
        return `${base} bg-emerald-500/20 text-emerald-100 ring-emerald-400/35`;
      case 'CANCELLED':
        return `${base} bg-rose-500/20 text-rose-100 ring-rose-400/35`;
      case 'CART':
      default:
        return `${base} bg-slate-600/40 text-slate-100 ring-slate-500/40`;
    }
  }
}
