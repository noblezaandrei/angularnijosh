import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AccountService, Profile } from '../../../core/account.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.css']
})
export class AccountComponent implements OnInit {
  profile: Profile = { name: '', email: '' };
  saving = false;
  saved = false;
  confirmingDelete = false;

  constructor(private accountService: AccountService, private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (!user) return;
    this.accountService.getProfile(user.email).subscribe({
      next: (profile) => { this.profile = profile; },
      error: (err) => console.error('Failed to load profile:', err)
    });
  }

  save(): void {
    this.saving = true;
    this.saved = false;
    this.accountService.updateProfile(this.profile.email, this.profile).subscribe({
      next: () => { this.saving = false; this.saved = true; },
      error: (err) => { console.error('Failed to save profile:', err); this.saving = false; }
    });
  }

  deleteAccount(): void {
    this.accountService.deleteAccount(this.profile.email).subscribe({
      next: () => {
        this.authService.logout();
        this.router.navigate(['/']);
      },
      error: (err) => console.error('Failed to delete account:', err)
    });
  }
}