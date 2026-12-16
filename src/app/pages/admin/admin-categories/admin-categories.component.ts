import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { Category } from '../../../models/category.model';
import { CategoryService } from '../../../services/category.service';
import { ModalService } from '../../../services/modal.service';
import { ToastService } from '../../../services/toast.service';
import { SkuUtils } from '../../../shared/utils/sku-utils';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [
    CommonModule,
    NzTableModule,
    NzButtonModule,
    NzIconModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzModalModule,
    NzTagModule,
    NzToolTipModule,
    FormsModule,
    ReactiveFormsModule,
    LoadingComponent,
  ],
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.css'
})
export class AdminCategoriesComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private modalService = inject(ModalService);
  private fb = inject(FormBuilder);
  private toastService = inject(ToastService);

  categories: Category[] = [];
  displayCategories: any[] = [];
  parentOptions: any[] = [];
  loading = true;
  isLoadingModal = false;
  isDeleteCategory: { [key: number]: boolean } = {};

  // Modal state
  isModalVisible = false;
  isEditMode = false;
  currentCategoryId: number | null = null;

  categoryForm: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    code: ['', [Validators.required, Validators.pattern(SkuUtils.CODE_INPUT_PATTERN)]],
    parentId: [null]
  });

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.loading = true;
    this.categoryService.getCategories().subscribe({
      next: (res) => {
        this.categories = res;
        this.calculateTotalProductCount(this.categories);
        this.processCategories();
        this.loading = false;
      },
      error: () => {
        this.toastService.showError('Không thể tải danh sách danh mục');
        this.loading = false;
      }
    });
  }

  calculateTotalProductCount(list: Category[]): number {
    let listTotal = 0;
    list.forEach(cat => {
      let currentTotal = cat.productCount || 0;
      if (cat.children && cat.children.length > 0) {
        currentTotal += this.calculateTotalProductCount(cat.children);
      }
      cat.totalProductCount = currentTotal;
      listTotal += currentTotal;
    });
    return listTotal;
  }

  processCategories() {
    this.displayCategories = [];
    this.parentOptions = [];
    this.flattenTree(this.categories, 0, this.displayCategories);
    this.flattenTree(this.categories, 0, this.parentOptions, true);
  }

  flattenTree(data: Category[], level: number, result: any[], isForSelect = false, parentId: number | null = null) {
    data.forEach(node => {
      // For select dropdown, skip the current category being edited and its children
      if (isForSelect && this.currentCategoryId && node.id === this.currentCategoryId) {
        return;
      }

      const flatNode = {
        ...node,
        level: level,
        parentId: parentId,
        expand: false, // Default to collapsed as requested
        displayName: isForSelect ? `${'-- '.repeat(level)}${node.name}` : node.name
      };

      result.push(flatNode);

      if (node.children && node.children.length > 0) {
        this.flattenTree(node.children, level + 1, result, isForSelect, node.id!);
      }
    });
  }

  get filteredCategories(): any[] {
    return this.displayCategories.filter(node => this.isRowVisible(node));
  }

  isRowVisible(data: any): boolean {
    if (data.level === 0) return true;
    const parent = this.displayCategories.find(c => c.id === data.parentId);
    if (!parent) return false;
    // For a row to be visible, its parent must be expanded and the parent itself must be visible
    return parent.expand && this.isRowVisible(parent);
  }

  showAddModal() {
    this.isEditMode = false;
    this.currentCategoryId = null;
    this.categoryForm.reset();
    this.processCategories(); // Refresh options without current edit ID
    this.isModalVisible = true;
  }

  showEditModal(category: any) {
    this.isEditMode = true;
    this.currentCategoryId = category.id;
    this.processCategories(); // Re-flatten to exclude current category from parent options

    // Find the original category object to get parentId
    // Actually our displayCategories has the data, but for parentId we need to check if it's top level

    this.categoryForm.patchValue({
      name: category.name,
      code: category.code,
      parentId: category.parentId || (this.findParentId(category.id, this.categories))
    });
    this.isModalVisible = true;
  }

  findParentId(id: number, list: Category[]): number | null {
    for (const cat of list) {
      if (cat.children && cat.children.some(child => child.id === id)) {
        return cat.id || null;
      }
      if (cat.children) {
        const foundId = this.findParentId(id, cat.children);
        if (foundId) return foundId;
      }
    }
    return null;
  }

  handleOk() {
    if (this.categoryForm.valid) {
      this.isLoadingModal = true;
      const formValue = this.categoryForm.value;
      const data = { ...formValue, code: SkuUtils.normalizeCode(formValue.code) };
      if (this.isEditMode && this.currentCategoryId) {
        this.categoryService.updateCategory(this.currentCategoryId, data).subscribe({
          next: () => {
            this.toastService.showSuccess('Cập nhật thành công');
            this.handleCancel();
            this.loadCategories();
          },
          error: (err: any) => this.toastService.showError(err.error?.message || 'Lỗi khi cập nhật')
        });
      } else {
        this.categoryService.createCategory(data).subscribe({
          next: () => {
            this.toastService.showSuccess('Thêm thành công');
            this.handleCancel();
            this.loadCategories();
            this.isLoadingModal = false;
          },
          error: (err: any) => this.toastService.showError(err.error?.message || 'Lỗi khi thêm mới')
        });
      }
    } else {
      Object.values(this.categoryForm.controls).forEach(control => {
        if (control.invalid) {
          control.markAsDirty();
          control.updateValueAndValidity({ onlySelf: true });
        }
      });
    }
  }

  handleCancel() {
    this.isModalVisible = false;
  }

  deleteCategory(id: number) {
    this.modalService.confirm({
      title: 'Xác nhận xóa',
      content: 'Xóa danh mục này có thể ảnh hưởng đến các sản phẩm liên quan. Bạn có chắc chắn?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      type: 'danger'
    }, () => {
      this.isDeleteCategory[id] = true;
      this.categoryService.deleteCategory(id).subscribe({
        next: () => {
          delete this.isDeleteCategory[id];
          this.toastService.showSuccess('Xóa thành công');
          this.loadCategories();
        },
        error: (err: any) => {
          delete this.isDeleteCategory[id];
          const msg = err.error?.message || 'Lỗi khi xóa';
          this.toastService.showError(msg);
        }
      });
    });
  }
}
