import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../../shared/services/api.config';
import type { RecommendedProduct } from '../store-models/recommended-product.model';

@Injectable({ providedIn: 'root' })
export class RecommendationApiService {
  private readonly base = `${API_CONFIG.baseUrl}/recommendations`;

  constructor(private readonly http: HttpClient) {}

  getForUser(userId: number, viewed: number[], limit = 8): Observable<RecommendedProduct[]> {
    return this.http.post<RecommendedProduct[]>(`${this.base}/${userId}`, {
      viewed,
      limit
    });
  }
}
