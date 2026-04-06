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

  categories: string[] = [];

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
        this.updateCategories();
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load products.';
        this.loading = false;
      }
    });
  }

  updateCategories(): void {
    const uniqueCategories = [...new Set(this.products.map(p => p.category))];
    this.categories = ['All', ...uniqueCategories];
  }

  filterBy(category: string): void {
    this.selectedCategory = category;
    this.filteredProducts = category === 'All'
      ? this.products
      : this.products.filter(p => p.category === category);
  }
}
