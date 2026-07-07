import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  _id?: string;
  customerEmail: string;
  storeId: string;
  items: OrderItem[];
  total: number;
  status: 'Order Placed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private apiUrl = 'http://localhost:3000/api/orders';

  constructor(private http: HttpClient) {}

  getByCustomer(email: string): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}?customerEmail=${encodeURIComponent(email)}`).pipe(
      catchError(() => of([]))
    );
  }

  create(order: Order): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, order);
  }

  cancel(id: string): Observable<Order> {
    return this.http.patch<Order>(`${this.apiUrl}/${id}/status`, { status: 'Cancelled' });
  }
}