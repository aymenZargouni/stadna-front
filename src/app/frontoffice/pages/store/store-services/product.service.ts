import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product } from '../store-models/product.model';
import { API_CONFIG } from '../../../../shared/services/api.config';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/products`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/getAllProducts`);
  }

  /** Public store listing — backend returns available=true only (includes out of stock) */
  getCatalog(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/catalog`);
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/getProductById/${id}`);
  }

  create(product: Product): Observable<Product> {
    return this.http.post<Product>(`${this.apiUrl}/addProduct`, product);
  }

  update(id: number, product: Product): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/updateProduct/${id}`, product);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/deleteProduct/${id}`);
  }
}