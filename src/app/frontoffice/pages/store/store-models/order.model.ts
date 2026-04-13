import type { Product } from './product.model';

export type OrderStatus = 'CART' | 'PENDING' | 'COMPLETED' | 'CANCELLED';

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
