import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService, Store } from '../../../core/store.service';

@Component({
  selector: 'app-store-approvals',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './store-approvals.component.html',
  styleUrls: ['./store-approvals.component.css']
})
export class StoreApprovalsComponent implements OnInit {
  stores: Store[] = [];
  loading = true;
  filter: 'pending' | 'all' = 'pending';

  constructor(private storeService: StoreService) {}

  ngOnInit(): void {
    this.loadStores();
  }

  loadStores(): void {
    this.loading = true;
    this.storeService.getAllStores().subscribe({
      next: (stores) => { this.stores = stores; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  get visibleStores(): Store[] {
    return this.filter === 'pending'
      ? this.stores.filter(s => s.status === 'pending')
      : this.stores;
  }

  setFilter(filter: 'pending' | 'all'): void {
    this.filter = filter;
  }

  approve(store: Store): void {
    this.updateStatus(store, 'approved');
  }

  reject(store: Store): void {
    this.updateStatus(store, 'rejected');
  }

  deactivate(store: Store): void {
    this.updateStatus(store, 'deactivated');
  }

  private updateStatus(store: Store, status: Store['status']): void {
    if (!store._id) return;
    this.storeService.setStoreStatus(store._id, status).subscribe({
      next: (updated) => {
        this.stores = this.stores.map(s => s._id === updated._id ? updated : s);
      },
      error: (err) => console.error('Failed to update store status:', err)
    });
  }
}