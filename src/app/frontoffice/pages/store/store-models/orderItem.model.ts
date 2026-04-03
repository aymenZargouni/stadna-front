import { Product } from './product.model';

export interface OrderItem {
  id?: number;
  productName: string;
  priceAtOrder: number;
  quantity: number;
  product?: Product;
}