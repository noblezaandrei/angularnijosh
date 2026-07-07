import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { CartService } from '../../../core/cart.service';
import { OrderService, Order, OrderItem } from '../../../core/order.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent {
  checkingOut = false;
  checkoutError = '';

  constructor(
    private cart: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private router: Router
  ) {}

  get cartItems() {
    return this.cart.items();
  }

  get total() {
    return this.cart.total();
  }

  clearCart(): void {
    this.cart.clear();
  }

  checkout(): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    const items = this.cartItems;
    if (items.length === 0) return;

    this.checkingOut = true;
    this.checkoutError = '';

    // Group cart items by store, since each store's items become a separate order
    const groupedByStore = new Map<string, typeof items>();
    for (const item of items) {
      const storeId = item.storeId || 'unknown';
      if (!groupedByStore.has(storeId)) groupedByStore.set(storeId, []);
      groupedByStore.get(storeId)!.push(item);
    }

    const orderRequests = Array.from(groupedByStore.entries()).map(([storeId, storeItems]) => {
      const orderItems: OrderItem[] = storeItems.map(i => ({
        productId: i.id.toString(),
        name: i.name,
        price: i.price,
        qty: i.qty
      }));
      const orderTotal = storeItems.reduce((sum, i) => sum + i.price * i.qty, 0);

      const order: Order = {
        customerEmail: user.email,
        storeId,
        items: orderItems,
        total: orderTotal,
        status: 'Order Placed'
      };

      return this.orderService.create(order);
    });

    Promise.all(orderRequests.map(req => req.toPromise()))
      .then(() => {
        this.checkingOut = false;
        this.cart.clear();
        this.router.navigate(['/orders']);
      })
      .catch((err) => {
        console.error('Checkout failed:', err);
        this.checkingOut = false;
        this.checkoutError = 'Something went wrong placing your order. Try again.';
      });
  }
}