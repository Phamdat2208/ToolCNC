import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { CustomInputComponent } from '../../shared/components/custom-input/custom-input.component';

const GENERIC_ERROR_MESSAGE = 'Có lỗi xảy ra, vui lòng thử lại sau.';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, NzFormModule, NzButtonModule, NzIconModule, CustomInputComponent],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);

  forgotForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  isLoading = false;
  /** True once the backend accepted the request; the page then shows a neutral confirmation. */
  emailSent = false;

  submitForm(): void {
    if (this.forgotForm.invalid) {
      this.forgotForm.controls.email.markAsDirty();
      this.forgotForm.controls.email.updateValueAndValidity({ onlySelf: true });
      return;
    }

    this.isLoading = true;
    this.authService.forgotPassword(this.forgotForm.controls.email.value).subscribe({
      next: () => {
        this.isLoading = false;
        this.emailSent = true;
      },
      error: () => {
        this.isLoading = false;
        this.toastService.showError(GENERIC_ERROR_MESSAGE);
      },
    });
  }

  enterAnotherEmail(): void {
    this.forgotForm.reset();
    this.emailSent = false;
  }
}
