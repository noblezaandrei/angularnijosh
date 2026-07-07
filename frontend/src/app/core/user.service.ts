import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface AppUser {
  _id?: string;
  name: string;
  email: string;
  role: 'admin' | 'store-owner' | 'customer';
  active?: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private apiUrl = 'http://localhost:3000/api/users';

  constructor(private http: HttpClient) {}

  getAllUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(this.apiUrl).pipe(catchError(() => of([])));
  }

  setUserActive(id: string, active: boolean): Observable<AppUser> {
    return this.http.patch<AppUser>(`${this.apiUrl}/${id}/status`, { active });
  }
}