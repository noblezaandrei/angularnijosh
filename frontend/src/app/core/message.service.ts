import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

export interface Message {
  _id?: string;
  storeId: string;
  customerEmail: string;
  sender: 'customer' | 'store-owner';
  text: string;
  createdAt?: string;
}

export interface Conversation {
  storeId: string;
  storeName: string;
  lastMessage?: string;
  lastAt?: string;
}

export interface StoreConversation {
  customerEmail: string;
  lastMessage?: string;
  lastAt?: string;
}

@Injectable({ providedIn: 'root' })
export class MessageService {
  private apiUrl = 'http://localhost:3000/api/messages';

  constructor(private http: HttpClient) {}

  getConversations(customerEmail: string): Observable<Conversation[]> {
    return this.http.get<Conversation[]>(`${this.apiUrl}/conversations?customerEmail=${encodeURIComponent(customerEmail)}`).pipe(
      catchError(() => of([]))
    );
  }

  getStoreConversations(storeId: string): Observable<StoreConversation[]> {
    return this.http.get<StoreConversation[]>(`${this.apiUrl}/store-conversations?storeId=${storeId}`).pipe(
      catchError(() => of([]))
    );
  }

  getThread(storeId: string, customerEmail: string): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}?storeId=${storeId}&customerEmail=${encodeURIComponent(customerEmail)}`).pipe(
      catchError(() => of([]))
    );
  }

  sendMessage(message: Message): Observable<Message> {
    return this.http.post<Message>(this.apiUrl, message);
  }
}