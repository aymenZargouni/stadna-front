import { OrderItem } from './orderItem.model';

export type OrderStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface Order {
  id?: number;
  userId: string;
  totalPrice?: number;
  date?: string;
  status?: OrderStatus;
  paymentMethod: string;
  shippingAddress: string;
  recipientName: string;
  recipientPhone: string;
  orderItems?: OrderItem[];
}