import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService, Category } from '../../../core/category.service';

@Component({
  selector: 'app-category-manage',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './category-manage.component.html',
  styleUrls: ['./category-manage.component.css']
})
export class CategoryManageComponent implements OnChanges {
  @Input() storeId: string | undefined;

  categories: Category[] = [];
  newCategoryName = '';
  editingId: string | null = null;
  editingName = '';
  loading = true;

  constructor(private categoryService: CategoryService) {}

  ngOnChanges(): void {
    if (this.storeId) this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.categoryService.getByStore(this.storeId!).subscribe({
      next: (cats) => { this.categories = cats; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  addCategory(): void {
    const name = this.newCategoryName.trim();
    if (!name || !this.storeId) return;

    this.categoryService.create({ storeId: this.storeId, name }).subscribe({
      next: (cat) => {
        this.categories = [...this.categories, cat];
        this.newCategoryName = '';
      },
      error: (err) => console.error('Failed to add category:', err)
    });
  }

  startEdit(cat: Category): void {
    this.editingId = cat._id!;
    this.editingName = cat.name;
  }

  cancelEdit(): void {
    this.editingId = null;
    this.editingName = '';
  }

  saveEdit(id: string): void {
    const name = this.editingName.trim();
    if (!name) return;

    this.categoryService.update(id, name).subscribe({
      next: (updated) => {
        this.categories = this.categories.map(c => c._id === id ? updated : c);
        this.cancelEdit();
      },
      error: (err) => console.error('Failed to update category:', err)
    });
  }

  deleteCategory(id: string): void {
    this.categoryService.delete(id).subscribe({
      next: () => { this.categories = this.categories.filter(c => c._id !== id); },
      error: (err) => console.error('Failed to delete category:', err)
    });
  }
}