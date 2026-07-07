import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService, StoreProduct } from '../../../core/product.service';
import { CategoryService, Category } from '../../../core/category.service';

@Component({
  selector: 'app-product-manage',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-manage.component.html',
  styleUrls: ['./product-manage.component.css']
})
export class ProductManageComponent implements OnChanges {
  @Input() storeId: string | undefined;

  products: StoreProduct[] = [];
  categories: Category[] = [];
  loading = true;

  showForm = false;
  editingProduct: StoreProduct | null = null;
  form: Partial<StoreProduct> = {};

  constructor(private productService: ProductService, private categoryService: CategoryService) {}

  ngOnChanges(): void {
    if (this.storeId) {
      this.loadProducts();
      this.categoryService.getByStore(this.storeId).subscribe(cats => this.categories = cats);
    }
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getByStore(this.storeId!).subscribe({
      next: (products) => { this.products = products; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  openCreateForm(): void {
    this.editingProduct = null;
    this.form = { name: '', description: '', price: 0, stock: 0 };
    this.showForm = true;
  }

  openEditForm(product: StoreProduct): void {
    this.editingProduct = product;
    this.form = { ...product };
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingProduct = null;
  }

  saveProduct(): void {
  if (!this.form.name || !this.storeId) return;

  const payload: StoreProduct = {
    id: this.editingProduct?.id ?? '',
    storeId: this.storeId,
    name: this.form.name!,
    description: this.form.description || '',
    price: Number(this.form.price) || 0,
    stock: Number(this.form.stock) || 0,
    categoryId: this.form.categoryId
  };

  const request$ = this.editingProduct?._id
    ? this.productService.update(this.editingProduct._id, payload)
    : this.productService.create(payload);

  request$.subscribe({
    next: () => { this.loadProducts(); this.closeForm(); },
    error: (err) => console.error('Failed to save product:', err)
  });
}

  deleteProduct(product: StoreProduct): void {
    if (!product._id) return;
    this.productService.delete(product._id).subscribe({
      next: () => { this.products = this.products.filter(p => p._id !== product._id); },
      error: (err) => console.error('Failed to delete product:', err)
    });
  }

  categoryName(id: string | undefined): string {
    return this.categories.find(c => c._id === id)?.name || 'Uncategorized';
  }
}