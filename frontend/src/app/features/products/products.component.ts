import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { CartService, Product } from '../../core/cart.service';
import { AuthService } from '../../core/auth.service';
import { ScrollRevealDirective } from '../../core/scroll-reveal.directive';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, RouterModule, ScrollRevealDirective],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  products: Product[] = [];
  loading = true;
  error = false;
  recentlyAddedId: string | null = null;

  private apiUrl = 'http://localhost:3000/api/products';
  private confettiColors = ['#FF6B6B', '#8B5CF6', '#14B8A6', '#F59E0B'];

  constructor(
    private cart: CartService,
    private router: Router,
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.products = data.map(p => ({
          id: p._id, name: p.name, description: p.description,
          price: p.price, imageUrl: p.imageUrl, storeId: p.storeId
        }));
        this.loading = false;
      },
      error: (err) => { console.error('Failed to load products:', err); this.error = true; this.loading = false; }
    });
  }

  addToCart(product: Product, event: MouseEvent): void {
    this.cart.addItem(product);
    this.recentlyAddedId = product.id;
    this.burstConfetti(event.clientX, event.clientY);
    setTimeout(() => {
      if (this.recentlyAddedId === product.id) this.recentlyAddedId = null;
    }, 700);
  }

  private burstConfetti(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      const particle = document.createElement('div');
      particle.className = 'confetti-particle';
      const angle = (Math.PI * 2 * i) / 12;
      const distance = 60 + Math.random() * 40;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      particle.style.setProperty('--confetti-transform', `translate(${tx}px, ${ty}px) rotate(${Math.random() * 360}deg)`);
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.background = this.confettiColors[i % this.confettiColors.length];
      document.body.appendChild(particle);
      setTimeout(() => particle.remove(), 700);
    }
  }

  messageSeller(product: Product): void {
    if (!this.authService.isLoggedIn()) { this.router.navigate(['/login']); return; }
    this.router.navigate(['/messages'], { queryParams: { storeId: product.storeId } });
  }
}