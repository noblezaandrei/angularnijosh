import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface Store {
  _id?: string;
  name: string;
  description?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'deactivated';
  ownerEmail?: string;
  address?: string;
  lat?: number;
  lng?: number;
}

@Injectable({ providedIn: 'root' })
export class StoreService {
  private apiUrl = 'http://localhost:3000/api/stores';

  constructor(private http: HttpClient) {}

  getStoresByOwner(ownerEmail: string): Observable<Store[]> {
    return this.http.get<Store[]>(`${this.apiUrl}?ownerEmail=${encodeURIComponent(ownerEmail)}`).pipe(
      catchError(() => of([]))
    );
  }

  getAllStores(): Observable<Store[]> {
    return this.http.get<Store[]>(this.apiUrl).pipe(catchError(() => of([])));
  }

  getStoreById(id: string): Observable<Store | null> {
    return this.http.get<Store>(`${this.apiUrl}/${id}`).pipe(catchError(() => of(null)));
  }

  createStore(store: Store): Observable<Store> {
    return this.http.post<Store>(this.apiUrl, store);
  }

  updateStore(id: string, store: Partial<Store>): Observable<Store> {
    return this.http.put<Store>(`${this.apiUrl}/${id}`, store);
  }

  setStoreStatus(id: string, status: Store['status']): Observable<Store> {
    return this.http.patch<Store>(`${this.apiUrl}/${id}/status`, { status });
  }
}