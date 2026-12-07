import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  ArrowLeftOutline,
  CloseCircleOutline,
  EyeInvisibleOutline,
  EyeOutline,
  LockOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  const RESET_TOKEN = 'token_Abc-123';
  const VALID_PASSWORD = 'Abcdef1!';

  let authService: jasmine.SpyObj<AuthService>;
  let toastService: jasmine.SpyObj<ToastService>;
  let harness: RouterTestingHarness;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['resetPassword']);
    toastService = jasmine.createSpyObj<ToastService>('ToastService', ['showSuccess', 'showError']);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'reset-password', component: ResetPasswordComponent },
          { path: 'login', children: [] },
        ]),
        provideNoopAnimations(),
        provideNzIcons([ArrowLeftOutline, CloseCircleOutline, EyeInvisibleOutline, EyeOutline, LockOutline]),
        { provide: AuthService, useValue: authService },
        { provide: ToastService, useValue: toastService },
      ],
    });
  });

  async function openResetPage(url: string): Promise<ResetPasswordComponent> {
    harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl(url, ResetPasswordComponent);
    await harness.fixture.whenStable();
    harness.detectChanges();
    return component;
  }

  async function openPageWithToken(): Promise<ResetPasswordComponent> {
    return openResetPage(`/reset-password#token=${RESET_TOKEN}`);
  }

  async function submit(component: ResetPasswordComponent, password: string, confirm: string): Promise<void> {
    component.resetForm.setValue({ newPassword: password, confirmPassword: confirm });
    component.submitForm();
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('should show the invalid-link state when the URL has no token', async () => {
    const component = await openResetPage('/reset-password');

    expect(component.viewState).toBe('invalid-link');
  });

  it('should explain the problem when the URL has no token', async () => {
    await openResetPage('/reset-password');

    expect(harness.routeNativeElement?.textContent).toContain('Liên kết không hợp lệ');
  });

  it('should show the form when the URL carries a token', async () => {
    const component = await openPageWithToken();

    expect(component.viewState).toBe('form');
  });

  it('should remove the token from the URL after reading it', async () => {
    await openPageWithToken();

    expect(TestBed.inject(Router).url).toBe('/reset-password');
  });

  it('should never write the token to local or session storage', async () => {
    const localSetItem = spyOn(localStorage, 'setItem').and.callThrough();
    const sessionSetItem = spyOn(sessionStorage, 'setItem').and.callThrough();

    await openPageWithToken();

    expect(JSON.stringify([localSetItem.calls.allArgs(), sessionSetItem.calls.allArgs()])).not.toContain(RESET_TOKEN);
  });

  it('should keep the form invalid when the two passwords differ', async () => {
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, 'Abcdef2!');

    expect(component.resetForm.controls.confirmPassword.hasError('mismatch')).toBeTrue();
  });

  it('should not call the service when the two passwords differ', async () => {
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, 'Abcdef2!');

    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('should reject a password that breaks the policy', async () => {
    const component = await openPageWithToken();

    await submit(component, 'abcdefg1!', 'abcdefg1!');

    expect(component.resetForm.controls.newPassword.hasError('pattern')).toBeTrue();
  });

  it('should revalidate the confirmation when the password changes afterwards', async () => {
    const component = await openPageWithToken();
    component.resetForm.setValue({ newPassword: VALID_PASSWORD, confirmPassword: VALID_PASSWORD });

    component.resetForm.controls.newPassword.setValue('Abcdef3!');

    expect(component.resetForm.controls.confirmPassword.hasError('mismatch')).toBeTrue();
  });

  it('should send the token and the new password when the form is valid', async () => {
    authService.resetPassword.and.returnValue(of({ message: 'ok' }));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(authService.resetPassword).toHaveBeenCalledOnceWith(RESET_TOKEN, VALID_PASSWORD);
  });

  it('should show a success toast when the reset succeeds', async () => {
    authService.resetPassword.and.returnValue(of({ message: 'ok' }));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(toastService.showSuccess).toHaveBeenCalledTimes(1);
  });

  it('should navigate to the login page when the reset succeeds', async () => {
    authService.resetPassword.and.returnValue(of({ message: 'ok' }));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('should switch to the invalid-link state when the backend answers 400', async () => {
    authService.resetPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(component.viewState).toBe('invalid-link');
  });

  it('should show an error toast when the backend answers 500', async () => {
    authService.resetPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(toastService.showError).toHaveBeenCalledTimes(1);
  });

  it('should keep the form when the backend answers 500', async () => {
    authService.resetPassword.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const component = await openPageWithToken();

    await submit(component, VALID_PASSWORD, VALID_PASSWORD);

    expect(component.viewState).toBe('form');
  });
});
