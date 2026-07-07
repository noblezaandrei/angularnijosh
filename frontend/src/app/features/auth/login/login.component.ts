import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email = '';
  password = '';
  loading = false;
  error = '';

  constructor(private authService: AuthService, private router: Router) {}

  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error = 'Enter your email and password.';
      return;
    }
    this.loading = true;
    this.error = '';

    this.authService.login(this.email, this.password).subscribe({
      next: (user) => {
        this.loading = false;
        document.body.setAttribute('data-role', user.role);
        const redirect = user.role === 'admin' ? '/admin' : user.role === 'store-owner' ? '/store-owner' : '/';
        this.router.navigate([redirect]);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Login failed. Check your email and password.';
      }
    });
  }
}