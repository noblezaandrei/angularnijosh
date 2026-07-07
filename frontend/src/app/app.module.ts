import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { CartComponent } from './features/admin/cart/cart.component';
import { ProductsComponent } from './features/products/products.component';
import { OrdersComponent } from './features/orders/orders.component';
import { HomeComponent } from './features/home/home.component';

// Admin
import { StoreApprovalsComponent } from './features/admin/store-approvals/store-approvals.component';
import { AccountManagementComponent } from './features/admin/account-management/account-management.component';
import { AdminComponent } from './features/admin/admin.component';

// Store Owner
import { StoreCreateComponent } from './features/store-owner/store-create/store-create.component';
import { CategoryManageComponent } from './features/store-owner/category-manage/category-manage.component';
import { StoreOwnerComponent } from './features/store-owner/store-owner.component';

// Auth
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';

@NgModule({
  declarations: [AppComponent, LoginComponent, RegisterComponent],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    CartComponent,
    ProductsComponent,
    OrdersComponent,
    HomeComponent,
    StoreApprovalsComponent,
    AccountManagementComponent,
    AdminComponent,
    StoreCreateComponent,
    CategoryManageComponent,
    StoreOwnerComponent
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }