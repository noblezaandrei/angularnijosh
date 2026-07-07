import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService, Order } from '../../core/order.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.css']
})
export class OrdersComponent implements OnInit {
  stages = ['Order Placed', 'Processing', 'Shipped', 'Delivered'];
  orders: Order[] = [];
  loading = true;

  constructor(private orderService: OrderService, private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (!user) { this.loading = false; return; }

    this.orderService.getByCustomer(user.email).subscribe({
      next: (orders) => { this.orders = orders; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  stageIndex(status: string): number {
    return this.stages.indexOf(status);
  }

  cancelOrder(order: Order): void {
    if (!order._id) return;
    this.orderService.cancel(order._id).subscribe({
      next: (updated) => {
        this.orders = this.orders.map(o => o._id === updated._id ? updated : o);
      },
      error: (err) => console.error('Failed to cancel order:', err)
    });
  }
}