import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService, AuthUser } from './core/auth.service';
import { CartService } from './core/cart.service';
import { routeFadeSlide } from './core/route-animations';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  animations: [routeFadeSlide]
})
export class AppComponent implements OnInit {
  title = 'YourMarket';
  currentUser: AuthUser | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    public cart: CartService
  ) {}

  ngOnInit(): void {
    this.refreshUser();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.refreshUser());
  }

  private refreshUser(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.applyRoleTheme();
  }

  get cartItemCount(): number {
    return this.cart.items().reduce((sum, i) => sum + i.qty, 0);
  }

  private applyRoleTheme(): void {
    const role = this.currentUser?.role ?? 'customer';
    document.body.setAttribute('data-role', role);
  }

  prepareRoute(outlet: RouterOutlet) {
    return outlet && outlet.isActivated
      ? outlet.activatedRoute?.routeConfig?.path
      : '';
  }

  logout(): void {
    this.authService.logout();
    this.currentUser = null;
    document.body.setAttribute('data-role', 'customer');
    this.router.navigate(['/']);
  }
}