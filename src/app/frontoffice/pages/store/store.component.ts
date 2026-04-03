import { Component,OnInit } from '@angular/core';
import { ProductService } from './store-services/product.service';
import { Product } from './store-models/product.model';
@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrl: './store.component.css'
})
export class StoreComponent  implements OnInit {
   products: Product[] = [];
  filteredProducts: Product[] = [];
  selectedCategory = 'All';
  loading = false;
  error = '';

  categories = ['All', 'Kits', 'Boots', 'Balls', 'Accessories'];

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getAll().subscribe({
      next: (data) => {
        this.products = data;
        this.filteredProducts = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load products.';
        this.loading = false;
      }
    });
  }

  filterBy(category: string): void {
    this.selectedCategory = category;
    this.filteredProducts = category === 'All'
      ? this.products
      : this.products.filter(p => p.category === category);
  }
}
