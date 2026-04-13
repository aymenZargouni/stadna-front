import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UploadService {

  private baseUrl = 'http://localhost:8081/api';

  constructor(private http: HttpClient) {}

  upload(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.baseUrl}/upload`, formData, { responseType: 'text' });
  }

  uploadImages(files: File[], productId: number) {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    formData.append('productId', productId.toString());
    return this.http.post<string[]>(`${this.baseUrl}/products/upload`, formData);
  }
}