import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { CustomInputComponent } from '../../shared/components/custom-input/custom-input.component';
import { PASSWORD_PATTERN, PASSWORD_RULE_MESSAGE } from '../../shared/constants/password.constants';
import { passwordMatchValidator } from '../../shared/validators/password-match.validator';

const GENERIC_ERROR_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại sau.';
const RESET_SUCCESS_MESSAGE = 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.';
const BAD_REQUEST_STATUS = 400;

type ResetViewState = 'form' | 'invalid-link';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, NzFormModule, NzButtonModule, NzIconModule, CustomInputComponent],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css',
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toastService = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  /** Kept in memory only: never written to storage, logged, or left in the URL. */
  private token: string | null = null;

  viewState: ResetViewState = 'invalid-link';
  isLoading = false;

  resetForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    confirmPassword: ['', [Validators.required, passwordMatchValidator('newPassword')]],
  });

  get passwordError(): string {
    const control = this.resetForm.controls.newPassword;
    if (control.hasError('required')) return 'Vui lòng nhập mật khẩu mới!';
    if (control.hasError('pattern')) return PASSWORD_RULE_MESSAGE;
    return '';
  }

  get confirmPasswordError(): string {
    const control = this.resetForm.controls.confirmPassword;
    if (control.hasError('required')) return 'Vui lòng xác nhận mật khẩu!';
    if (control.hasError('mismatch')) return 'Hai mật khẩu không khớp!';
    return '';
  }

  ngOnInit(): void {
    this.token = this.readTokenFromFragment();
    this.viewState = this.token ? 'form' : 'invalid-link';
    this.removeFragmentFromUrl();

    this.resetForm.controls.newPassword.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetForm.controls.confirmPassword.updateValueAndValidity());
  }

  submitForm(): void {
    if (this.resetForm.invalid || !this.token) {
      Object.values(this.resetForm.controls).forEach((control) => {
        control.markAsDirty();
        control.updateValueAndValidity({ onlySelf: true });
      });
      return;
    }

    this.isLoading = true;
    this.authService.resetPassword(this.token, this.resetForm.controls.newPassword.value).subscribe({
      next: () => {
        this.isLoading = false;
        this.token = null;
        this.toastService.showSuccess(RESET_SUCCESS_MESSAGE);
        this.router.navigate(['/login']);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        // Decide by status only: error bodies may be Base64-masked in production.
        if (error.status === BAD_REQUEST_STATUS) {
          this.token = null;
          this.viewState = 'invalid-link';
          return;
        }
        this.toastService.showError(GENERIC_ERROR_MESSAGE);
      },
    });
  }

  /** The link carries the token as `#token=...`; a fragment never reaches the server or Referer. */
  private readTokenFromFragment(): string | null {
    const fragment = this.route.snapshot.fragment;
    if (!fragment) {
      return null;
    }
    return new URLSearchParams(fragment).get('token') || null;
  }

  private removeFragmentFromUrl(): void {
    if (this.route.snapshot.fragment === null) {
      return;
    }
    this.router.navigate([], { relativeTo: this.route, fragment: undefined, replaceUrl: true });
  }
}
