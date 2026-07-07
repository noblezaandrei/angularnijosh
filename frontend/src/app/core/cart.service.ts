import { Injectable, signal, computed } from '@angular/core';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  storeId?: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  storeId?: string;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private itemsSignal = signal<CartItem[]>([]);

  items = this.itemsSignal.asReadonly();

  total = computed(() =>
    this.itemsSignal().reduce((sum, item) => sum + item.price * item.qty, 0)
  );

  addItem(product: Product): void {
    this.itemsSignal.update(items => {
      const existing = items.find(i => i.id === product.id);
      if (existing) {
        return items.map(i =>
          i.id === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...items, { id: product.id, name: product.name, price: product.price, qty: 1, storeId: product.storeId }];
    });
  }

  removeItem(id: string): void {
    this.itemsSignal.update(items => items.filter(i => i.id !== id));
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}