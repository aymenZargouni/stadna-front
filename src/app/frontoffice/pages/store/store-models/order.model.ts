import type { Product } from './product.model';

export type OrderStatus =
  | 'CART'
  | 'PLACED'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'DELIVERED'
  | 'CANCELLED';

/** Main fulfillment chain (excludes open cart + terminal cancel). */
export const FULFILLMENT_SEQUENCE: Exclude<OrderStatus, 'CART' | 'CANCELLED'>[] = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'DELIVERED'
];

export interface OrderItemLine {
  id?: number;
  productName?: string;
  priceAtOrder?: number;
  quantity?: number;
  product?: Product;
}

export interface StoreOrder {
  id?: number;
  userId?: string;
  totalPrice?: number;
  date?: string;
  status?: OrderStatus;
  paymentMethod?: string;
  shippingAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  orderItems?: OrderItemLine[];
}
