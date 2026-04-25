import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { Product } from '../store-models/product.model';
import { API_CONFIG } from '../../../../shared/services/api.config';

@Injectable({ providedIn: 'root' })
export class WishlistService {

private base = `${API_CONFIG.baseUrl}/wishlist`;

  // ✅ reactive count for navbar badge
  private countSubject = new BehaviorSubject<number>(0);
  count$ = this.countSubject.asObservable();

  constructor(private http: HttpClient) {}


add(productId: number): Observable<string> {
  const params = new HttpParams().set('productId', String(productId));
  return this.http.post(`${this.base}/add`, {}, { params, responseType: 'text' });
}

remove(productId: number): Observable<string> {
  const params = new HttpParams().set('productId', String(productId));
  return this.http.delete(`${this.base}/remove`, { params, responseType: 'text' });
}

getWishlist(): Observable<Product[]> {
  return this.http.get<Product[]>(`${this.base}`);
}


  check(productId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.base}/check?productId=${productId}`);
  }

  updateCount(): void {
    this.getWishlist().subscribe({
      next: (items) => this.countSubject.next(items.length),
      error: () => this.countSubject.next(0)
    });
  }

  clearCount(): void {
    this.countSubject.next(0);
  }
}
