import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../../frontoffice/pages/store/store-services/product.service';
import { Product } from '../../../frontoffice/pages/store/store-models/product.model';

@Component({
  selector: 'app-admin-store',
  templateUrl: './admin-store.component.html',
  styleUrl: './admin-store.component.css'
})
export class AdminStoreComponent implements OnInit {
  products: Product[] = [];
  loading = false;
  showModal = false;
  isEditing = false;
  selectedProduct: Product | null = null;

  form: Product = this.emptyForm();

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getAll().subscribe({
      next: (data) => { this.products = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  get lowStockCount(): number {
    return this.products.filter(p => p.nbInStore <= 5).length;
  }

  openAddModal(): void {
    this.isEditing = false;
    this.form = this.emptyForm();
    this.showModal = true;
  }

  openEditModal(product: Product): void {
    this.isEditing = true;
    this.form = { ...product };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveProduct(): void {
    if (this.isEditing && this.form.id) {
      this.productService.update(this.form.id, this.form).subscribe({
        next: () => { this.loadProducts(); this.closeModal(); }
      });
    } else {
      this.productService.create(this.form).subscribe({
        next: () => { this.loadProducts(); this.closeModal(); }
      });
    }
  }

  deleteProduct(id: number): void {
    if (confirm('Delete this product?')) {
      this.productService.delete(id).subscribe({
        next: () => this.loadProducts()
      });
    }
  }

  emptyForm(): Product {
    return { name: '', description: '', category: '', price: 0, nbInStore: 0, available: true };
  }
}