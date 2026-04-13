import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../../frontoffice/pages/store/store-services/product.service';
import { Product } from '../../../frontoffice/pages/store/store-models/product.model';
import { Category } from '../../../frontoffice/pages/store/store-models/category.model';
import { CategoryService } from '../../../frontoffice/pages/store/store-services/category.service';
import { UploadService } from '../../../frontoffice/pages/store/store-services/upload.service';
import { LOW_STOCK_THRESHOLD, stockUi } from '../../../shared/utils/store-stock';

@Component({
  selector: 'app-admin-store',
  templateUrl: './admin-store.component.html',
  styleUrl: './admin-store.component.css'
})
export class AdminStoreComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];
  loading = false;
  showModal = false;
  showCategoryModal = false;
  isEditing = false;
  selectedProduct: Product | null = null;

  selectedCategoryFilter: number | null = null;
  editingCategoryId: number | null = null;

  editingImages: string[] = [];
  selectedFiles: File[] = [];
  previewUrls: string[] = [];

  form: Product = this.emptyForm();
  categoryForm: Category = this.emptyCategoryForm();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private uploadService: UploadService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  get categoryFormData(): Category {
    return this.categoryForm;
  }

  set categoryFormData(value: Category) {
    this.categoryForm = value;
  }

  get availableCount(): number {
    return this.products.filter(p => p.available).length;
  }

  get filteredProducts(): Product[] {
    return this.selectedCategoryFilter === null
      ? this.products
      : this.products.filter(p => p.category?.id === this.selectedCategoryFilter);
  }

  /**
   * Dynamic status for backoffice table (independent of raw `available` flag):
   * unavailable → Unavailable; available + 0 qty → Out of stock; 1…threshold → Low stock; else In stock.
   */
  adminDisplayStatus(p: Product): { label: string; className: string } {
    const base = 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium';
    if (!p.available) {
      return {
        label: 'Unavailable',
        className: `${base} bg-slate-600/50 text-slate-50 ring-1 ring-slate-500/60`
      };
    }
    const n = p.nbInStore ?? 0;
    if (n <= 0) {
      return {
        label: 'Out of stock',
        className: `${base} bg-rose-700/50 text-rose-50 ring-1 ring-rose-500/55`
      };
    }
    if (n <= LOW_STOCK_THRESHOLD) {
      return {
        label: 'Low stock',
        className: `${base} bg-amber-600/45 text-amber-50 ring-1 ring-amber-400/55`
      };
    }
    return {
      label: 'In stock',
      className: `${base} bg-emerald-700/45 text-emerald-50 ring-1 ring-emerald-500/50`
    };
  }

  /** Highlight rows that match storefront stock tiers */
  stockRowClass(p: Product): string {
    const base = 'hover:bg-white/[0.03]';
    const k = stockUi(p).kind;
    if (k === 'out') return `${base} bg-rose-500/[0.07] ring-1 ring-rose-500/15`;
    if (k === 'urgent' || k === 'low') return `${base} bg-amber-500/[0.06] ring-1 ring-amber-400/15`;
    return base;
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (data) => { this.categories = data; }
    });
  }

  openAddCategoryModal(): void {
    this.editingCategoryId = null;
    this.categoryForm = this.emptyCategoryForm();
    this.showCategoryModal = true;
  }

  openEditCategoryModal(category: Category): void {
    this.editingCategoryId = category.id ?? null;
    this.categoryForm = { ...category };
    this.showCategoryModal = true;
  }

  closeCategoryModal(): void {
    this.showCategoryModal = false;
  }

  saveCategory(): void {
    if (!this.categoryForm.name || !this.categoryForm.name.trim()) {
      return;
    }

    if (this.editingCategoryId) {
      this.categoryService.update(this.editingCategoryId, this.categoryForm).subscribe({
        next: () => { this.loadCategories(); this.closeCategoryModal(); }
      });
    } else {
      this.categoryService.create(this.categoryForm).subscribe({
        next: () => { this.loadCategories(); this.closeCategoryModal(); }
      });
    }
  }

  deleteCategory(id: number): void {
    if (!confirm('Delete this category?')) { return; }
    this.categoryService.delete(id).subscribe({
      next: () => {
        if (this.selectedCategoryFilter === id) {
          this.selectedCategoryFilter = null;
        }
        this.loadCategories();
      }
    });
  }

  getProductsByCategory(categoryId: number): Product[] {
    return this.products.filter(p => p.category?.id === categoryId);
  }

  getUncategorizedProducts(): Product[] {
    return this.products.filter(p => !p.category?.id);
  }

  emptyCategoryForm(): Category {
    return { name: '' };
  }

  emptyForm(): Product {
    return {
      name: '',
      description: '',
      category: null,
      price: 0,
      nbInStore: 0,
      available: true,
    };
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getAll().subscribe({
      next: (data) => { this.products = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.form = this.emptyForm();
    // ✅ Reset images when opening a fresh add modal
    this.selectedFiles = [];
    this.previewUrls = [];
    this.editingImages = [];
    this.showModal = true;
  }

  openEditModal(product: Product): void {
    this.isEditing = true;
    this.form = {
      ...product,
      imageUrls: product.imageUrls?.length ? [...product.imageUrls] : [],
      category: product.category ? { ...product.category } : null
    };
    this.selectedFiles = [];
    this.previewUrls = [];
    this.editingImages =
      product.imageUrls && product.imageUrls.length > 0
        ? [...product.imageUrls]
        : product.imageUrl
          ? [product.imageUrl]
          : [];
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  // ✅ Added
  onFilesSelected(event: any): void {
    const files: FileList = event.target.files;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      this.selectedFiles.push(file);

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewUrls.push(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  // ✅ Added
  removeImage(index: number): void {
    this.selectedFiles.splice(index, 1);
    this.previewUrls.splice(index, 1);
  }
  removeEditingImage(index: number): void {
  this.editingImages.splice(index, 1);
}
  
           
  saveProduct(): void {
    if (this.isEditing && this.form.id) {
      this.form.imageUrls = [...this.editingImages];
      this.form.imageUrl =
        this.editingImages.length > 0 ? this.editingImages[0] : undefined;

      this.productService.update(this.form.id, this.form).subscribe({
        next: (createdProduct) => {
          if (this.selectedFiles.length > 0 && createdProduct.id != null) {
            this.uploadService.uploadImages(this.selectedFiles, createdProduct.id).subscribe({
              next: () => {
                this.loadProducts();
                this.closeModal();
              },
              error: () => {
                this.loadProducts();
                this.closeModal();
              }
            });
          } else {
            this.loadProducts();
            this.closeModal();
          }
        },
        error: (err) => {
          alert(err?.error?.message || err?.message || 'Could not update product.');
        }
      });
    } else {
    this.productService.create(this.form).subscribe({
      next: (createdProduct) => {
        if (this.selectedFiles.length > 0 && createdProduct.id !== undefined) {
          this.uploadService.uploadImages(this.selectedFiles, createdProduct.id!).subscribe({
            next: () => { this.loadProducts(); this.closeModal(); },
            error: () => { this.loadProducts(); this.closeModal(); }
          });
        } else {
          this.loadProducts();
          this.closeModal();
        }
      }
    });
  }
}

       

  deleteProduct(id: number): void {
    if (!confirm('Delete this product?')) {
      return;
    }
    this.productService.delete(id).subscribe({
      next: () => this.loadProducts(),
      error: (err) => {
        const msg =
          err?.error?.message ||
          (typeof err?.error === 'string' ? err.error : null) ||
          err?.message ||
          'Could not delete (product may be in carts/orders — try again after refreshing).';
        alert(msg);
      }
    });
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'https://via.placeholder.com/400x300?text=No+Image';
  }
}