import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreCreateComponent } from './store-create/store-create.component';
import { CategoryManageComponent } from './category-manage/category-manage.component';
import { ProductManageComponent } from './product-manage/product-manage.component';
import { StoreMessagesComponent } from './messages/store-messages.component';
import { StoreService, Store } from '../../core/store.service';
import { AuthService } from '../../core/auth.service';

type OwnerTab = 'create-store' | 'categories' | 'products' | 'messages';

@Component({
  selector: 'app-store-owner',
  standalone: true,
  imports: [CommonModule, FormsModule, StoreCreateComponent, CategoryManageComponent, ProductManageComponent, StoreMessagesComponent],
  templateUrl: './store-owner.component.html',
  styleUrls: ['./store-owner.component.css']
})
export class StoreOwnerComponent implements OnInit {
  myStore: Store | null = null;
  currentUserEmail = '';
  activeTab: OwnerTab = 'create-store';
  looking = true;
  lookupError = '';

  constructor(private storeService: StoreService, private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.currentUserEmail = user.email;
      this.findMyStore(user.email);
    } else {
      this.looking = false;
    }
  }

  findMyStore(email: string): void {
    this.looking = true;
    this.storeService.getStoresByOwner(email).subscribe({
      next: (stores) => {
        this.looking = false;
        if (stores.length > 0) {
          this.myStore = stores[0];
          this.activeTab = 'products';
        } else {
          this.lookupError = 'No store yet — create one below.';
          this.activeTab = 'create-store';
        }
      },
      error: () => {
        this.looking = false;
        this.lookupError = 'Something went wrong looking up your store.';
      }
    });
  }

  onStoreSaved(store: Store): void {
    this.myStore = store;
    this.activeTab = 'products';
  }

  setTab(tab: OwnerTab): void {
    this.activeTab = tab;
  }
}