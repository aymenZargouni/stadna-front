export interface Product {
  id?: number;
  name: string;
  description: string;
  category: string;
  price: number;
  nbInStore: number;
  available: boolean;
  createdAt?: string;
  updatedAt?: string;
}