import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  name = '';
  email = '';
  password = '';
  role: 'customer' | 'store-owner' = 'customer';
  loading = false;
  error = '';

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    if (!this.name || !this.email || !this.password) {
      this.error = 'Fill in all fields.';
      return;
    }
    this.loading = true;
    this.error = '';

    this.authService.register({ name: this.name, email: this.email, password: this.password, role: this.role }).subscribe({
      next: (user) => {
        this.loading = false;
        document.body.setAttribute('data-role', user.role);
        this.router.navigate([user.role === 'store-owner' ? '/store-owner' : '/']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Registration failed. Try again.';
      }
    });
  }
}