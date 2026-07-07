import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService, AppUser } from '../../../core/user.service';

@Component({
  selector: 'app-account-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './account-management.component.html',
  styleUrls: ['./account-management.component.css']
})
export class AccountManagementComponent implements OnInit {
  users: AppUser[] = [];
  loading = true;
  roleFilter: 'all' | 'store-owner' | 'customer' = 'all';

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.userService.getAllUsers().subscribe({
      next: (users) => { this.users = users; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  get visibleUsers(): AppUser[] {
    return this.roleFilter === 'all'
      ? this.users.filter(u => u.role !== 'admin')
      : this.users.filter(u => u.role === this.roleFilter);
  }

  setRoleFilter(role: 'all' | 'store-owner' | 'customer'): void {
    this.roleFilter = role;
  }

  toggleActive(user: AppUser): void {
    if (!user._id) return;
    const nextActive = !(user.active ?? true);
    this.userService.setUserActive(user._id, nextActive).subscribe({
      next: (updated) => {
        this.users = this.users.map(u => u._id === updated._id ? updated : u);
      },
      error: (err) => console.error('Failed to update user status:', err)
    });
  }
}