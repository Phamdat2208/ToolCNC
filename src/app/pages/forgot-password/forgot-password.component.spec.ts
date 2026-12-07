import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import {
  ArrowLeftOutline,
  CheckCircleOutline,
  EyeInvisibleOutline,
  EyeOutline,
  MailOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let component: ForgotPasswordComponent;
  let authService: jasmine.SpyObj<AuthService>;
  let toastService: jasmine.SpyObj<ToastService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['forgotPassword']);
    toastService = jasmine.createSpyObj<ToastService>('ToastService', ['showError']);

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        provideNzIcons([ArrowLeftOutline, CheckCircleOutline, EyeInvisibleOutline, EyeOutline, MailOutline]),
        { provide: AuthService, useValue: authService },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function submitEmail(email: string): void {
    component.forgotForm.setValue({ email });
    component.submitForm();
    fixture.detectChanges();
  }

  function clickButtonWithText(text: string): void {
    const button = fixture.debugElement
      .queryAll(By.css('button'))
      .find((candidate) => candidate.nativeElement.textContent.includes(text));
    button?.nativeElement.click();
    fixture.detectChanges();
  }

  it('should call the service with the email when the email is valid', () => {
    authService.forgotPassword.and.returnValue(of({ message: 'ok' }));

    submitEmail('a@x.com');

    expect(authService.forgotPassword).toHaveBeenCalledOnceWith('a@x.com');
  });

  it('should show the confirmation panel when the backend accepts the request', () => {
    authService.forgotPassword.and.returnValue(of({ message: 'ok' }));

    submitEmail('a@x.com');

    expect(fixture.nativeElement.textContent).toContain('Nếu email tồn tại trong hệ thống');
  });

  it('should return to an empty form when the user chooses to enter another email', () => {
    authService.forgotPassword.and.returnValue(of({ message: 'ok' }));
    submitEmail('a@x.com');

    clickButtonWithText('Nhập lại email');

    expect(component.emailSent).toBeFalse();
    expect(component.forgotForm.controls.email.value).toBe('');
  });

  it('should not call the service when the email is malformed', () => {
    submitEmail('bad');

    expect(authService.forgotPassword).not.toHaveBeenCalled();
  });

  it('should not call the service when the email is empty', () => {
    submitEmail('');

    expect(authService.forgotPassword).not.toHaveBeenCalled();
  });

  it('should show an error toast when the backend fails', () => {
    authService.forgotPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    submitEmail('a@x.com');

    expect(toastService.showError).toHaveBeenCalledTimes(1);
  });

  it('should stay on the form when the backend fails', () => {
    authService.forgotPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    submitEmail('a@x.com');

    expect(component.emailSent).toBeFalse();
  });
});
