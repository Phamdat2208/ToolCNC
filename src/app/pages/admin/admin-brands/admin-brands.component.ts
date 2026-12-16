import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, AfterViewInit, TemplateRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { ImageCroppedEvent, ImageCropperComponent } from 'ngx-image-cropper';
import { finalize } from 'rxjs';
import { Brand, BrandService } from '../../../services/brand.service';
import { CloudinaryService } from '../../../services/cloudinary.service';
import { ModalService } from '../../../services/modal.service';
import { ToastService } from '../../../services/toast.service';
import { SkuUtils } from '../../../shared/utils/sku-utils';
import { LoadingComponent } from '../../../shared/components/loading/loading.component';
import { BaseTableComponent } from '../../../shared/components/base-table/base-table.component';
import { TableColumn, TableConfig, TablePageEvent } from '../../../models/table.model';

@Component({
  selector: 'app-admin-brands',
  standalone: true,
  imports: [
    CommonModule,
    NzButtonModule,
    NzIconModule,
    NzFormModule,
    NzInputModule,
    NzModalModule,
    NzToolTipModule,
    NzRadioModule,
    FormsModule,
    ReactiveFormsModule,
    ImageCropperComponent,
    LoadingComponent,
    BaseTableComponent
  ],
  templateUrl: './admin-brands.component.html',
  styleUrl: './admin-brands.component.css'
})
export class AdminBrandsComponent implements OnInit, AfterViewInit {
  @ViewChild('logoCell') logoCell!: TemplateRef<any>;
  @ViewChild('nameCell') nameCell!: TemplateRef<any>;
  @ViewChild('descCell') descCell!: TemplateRef<any>;
  @ViewChild('actionCell') actionCell!: TemplateRef<any>;

  private brandService = inject(BrandService);
  private modalService = inject(ModalService);
  private fb = inject(FormBuilder);
  private cloudinaryService = inject(CloudinaryService);
  private message = inject(NzMessageService);
  private toastService = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);
  public isLoadingModal = false;

  brands: Brand[] = [];
  loading = true;
  total = 0;
  page = 1;
  size = 10;

  // Modal state
  isModalVisible = false;
  isEditMode = false;
  currentBrandId: number | null = null;
  uploadMode: 'url' | 'upload' = 'url';

  // Cropper state
  imageChangedEvent: any = null;
  croppedImage: string = '';
  showCropper = false;
  previewLogoSrc: string | null = null;
  private _resizedBlob: Blob | null = null;
  private _selectedFile: File | null = null;

  brandForm: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    code: ['', [Validators.required, Validators.pattern(SkuUtils.CODE_INPUT_PATTERN)]],
    logoUrl: [''],
    description: ['']
  });

  columns: TableColumn<any>[] = [];
  tableConfig: TableConfig = {
    showPagination: true,
    pageSize: 10,
    pageSizeOptions: [10, 20, 50, 100],
    showSizeChanger: true,
    scrollX: '600px'
  };

  ngOnInit() {
    this.loadBrands();
  }

  ngAfterViewInit() {
    this.columns = [
      { key: 'id', label: 'ID', width: '50px', align: 'center' },
      { key: 'logoUrl', label: 'Logo', width: '120px', align: 'center', cellTemplate: this.logoCell },
      { key: 'name', label: 'Tên Thương hiệu', width: '150px', align: 'left', cellTemplate: this.nameCell },
      { key: 'code', label: 'Mã', width: '90px', align: 'center' },
      { key: 'description', label: 'Mô tả', width: '100px', align: 'left', cellTemplate: this.descCell },
      { key: 'action', label: 'Thao tác', width: '100px', align: 'center', cellTemplate: this.actionCell }
    ];
    this.cdr.detectChanges();
  }

  loadBrands() {
    this.loading = true;
    this.brandService.adminGetBrands(this.page - 1, this.size).subscribe({
      next: (res) => {
        if (res && res.content) {
          this.brands = [...res.content].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
          this.total = res.totalElements;
        } else if (Array.isArray(res)) {
          this.brands = [...res].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
          this.total = res.length;
        }
        this.loading = false;
      },
      error: () => {
        this.toastService.showError('Không thể tải danh sách thương hiệu');
        this.loading = false;
      }
    });
  }

  onTablePageChange(event: TablePageEvent): void {
      this.page = event.pageIndex;
      this.size = event.pageSize;
      this.loadBrands();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

  showAddModal() {
    this.isEditMode = false;
    this.currentBrandId = null;
    this.uploadMode = 'url';
    this.brandForm.reset();
    this.clearUploadState();
    this.isModalVisible = true;
  }

  showEditModal(brand: Brand) {
    this.isEditMode = true;
    this.currentBrandId = brand.id!;
    this.uploadMode = 'url';
    this.brandForm.patchValue({
      name: brand.name,
      code: brand.code,
      logoUrl: brand.logoUrl,
      description: brand.description
    });
    this.clearUploadState();
    this.isModalVisible = true;
  }

  handleCancel() {
    this.isModalVisible = false;
  }

  onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this._selectedFile = file;
      this.imageChangedEvent = event;
      this.showCropper = true;
    }
  }

  imageCropped(event: ImageCroppedEvent) {
    if (event.base64) {
      this.croppedImage = event.base64;
    }
  }

  cancelCrop() {
    this.showCropper = false;
    this.imageChangedEvent = null;
    this._selectedFile = null;
  }

  confirmCrop() {
    this.showCropper = false;

    // Auto-resize to exactly 400x400 (Centered with contain logic)
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext('2d')!;

      // Clear background to white (good for logos)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 400, 400);

      // Draw image centered and contained
      const scale = Math.min(400 / img.width, 400 / img.height);
      const x = (400 - img.width * scale) / 2;
      const y = (400 - img.height * scale) / 2;
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

      this.previewLogoSrc = canvas.toDataURL('image/jpeg', 0.9);
      canvas.toBlob((blob) => {
        this._resizedBlob = blob;
      }, 'image/jpeg', 0.9);
    };
    img.src = this.croppedImage;
  }

  clearUploadState() {
    this.imageChangedEvent = null;
    this.croppedImage = '';
    this.showCropper = false;
    this.previewLogoSrc = null;
    this._resizedBlob = null;
    this._selectedFile = null;
  }

  handleOk() {
    if (this.brandForm.valid) {
      this.isLoadingModal = true;
      const submit = (finalLogoUrl?: string) => {
        const data = { ...this.brandForm.value };
        data.code = SkuUtils.normalizeCode(data.code);
        if (finalLogoUrl) data.logoUrl = finalLogoUrl;

        const request$ = (this.isEditMode && this.currentBrandId)
          ? this.brandService.updateBrand(this.currentBrandId, data)
          : this.brandService.createBrand(data);

        request$.pipe(
          finalize(() => this.isLoadingModal = false)
        ).subscribe({
          next: () => {
            this.toastService.showSuccess(this.isEditMode ? 'Cập nhật thành công' : 'Thêm thành công');
            this.isModalVisible = false;
            this.loadBrands();
          },
          error: (err: any) => this.toastService.showError(err.error?.message || 'Lỗi khi lưu dữ liệu')
        });
      };

      if (this.uploadMode === 'upload' && this._resizedBlob) {
        this.message.loading('Đang xử lý logo...', { nzDuration: 0 });
        this.uploadLogo().then(url => {
          this.message.remove();
          submit(url);
        }).catch(() => {
          this.message.remove();
          this.isLoadingModal = false;
          this.toastService.showError('Không thể tải logo lên');
        });
      } else {
        submit();
      }
    }
  }

  uploadLogo(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this._resizedBlob) return reject('Không có logo để tải lên');

      this.cloudinaryService.uploadImage(this._resizedBlob)
        .subscribe({
          next: (res) => resolve(res.secure_url),
          error: (err) => {
            console.error('Lỗi upload logo lên Cloudinary:', err);
            reject(err);
          }
        });
    });
  }

  deleteBrand(id: number) {
    this.modalService.confirm({
      title: 'Xác nhận xóa',
      content: 'Dữ liệu thương hiệu này sẽ bị gỡ bỏ khỏi hệ thống. Bạn có chắc chắn?',
      okText: 'Xóa',
      cancelText: 'Hủy',
      type: 'danger'
    }, () => {
      this.brandService.deleteBrand(id).subscribe({
        next: () => {
          this.toastService.showSuccess('Xóa thành công');
          this.loadBrands();
        },
        error: () => this.toastService.showError('Lỗi khi xóa thương hiệu')
      });
    });
  }
}
