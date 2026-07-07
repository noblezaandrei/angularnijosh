import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Profile {
  name: string;
  email: string;
  phone?: string;
  address?: string;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private apiUrl = 'http://localhost:3000/api/account';

  constructor(private http: HttpClient) {}

  getProfile(email: string): Observable<Profile> {
    return this.http.get<Profile>(`${this.apiUrl}?email=${encodeURIComponent(email)}`);
  }

  updateProfile(email: string, profile: Partial<Profile>): Observable<Profile> {
    return this.http.put<Profile>(`${this.apiUrl}`, { email, ...profile });
  }

  deleteAccount(email: string): Observable<void> {
    return this.http.request<void>('delete', this.apiUrl, { body: { email } });
  }
}