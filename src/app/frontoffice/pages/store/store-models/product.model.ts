import { Category } from './category.model';
export interface Product {
  id?: number;
  name: string;
  description: string;
  category: Category | null;
  price: number;
  nbInStore: number;
  available: boolean;
  imageUrl?: string;
  imageUrls?: string[];
  createdAt?: string;
  updatedAt?: string;
}