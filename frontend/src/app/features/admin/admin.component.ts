import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreApprovalsComponent } from './store-approvals/store-approvals.component';
import { AccountManagementComponent } from './account-management/account-management.component';

type AdminTab = 'approvals' | 'accounts';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, StoreApprovalsComponent, AccountManagementComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent {
  activeTab: AdminTab = 'approvals';

  setTab(tab: AdminTab): void {
    this.activeTab = tab;
  }
}