import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Product } from './cart.service';

export interface StoreProduct extends Product {
  _id?: string;
  storeId: string;
  categoryId?: string;
  stock?: number;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private apiUrl = 'http://localhost:3000/api/products';

  constructor(private http: HttpClient) {}

  getByStore(storeId: string): Observable<StoreProduct[]> {
    return this.http.get<StoreProduct[]>(`${this.apiUrl}?storeId=${storeId}`).pipe(catchError(() => of([])));
  }

  create(product: StoreProduct): Observable<StoreProduct> {
    return this.http.post<StoreProduct>(this.apiUrl, product);
  }

  update(id: string, product: Partial<StoreProduct>): Observable<StoreProduct> {
    return this.http.put<StoreProduct>(`${this.apiUrl}/${id}`, product);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}