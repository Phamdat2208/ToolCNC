import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { ModalService } from './modal.service';
import { TokenRefreshCoordinatorService } from './token-refresh-coordinator.service';

describe('AuthService password reset requests', () => {
  const authApi = `${environment.apiUrl}/api/v1/auth`;
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ModalService, useValue: {} },
        { provide: TokenRefreshCoordinatorService, useValue: {} },
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should POST the email to the forgot-password endpoint', () => {
    service.forgotPassword('a@x.com').subscribe();

    const request = http.expectOne(`${authApi}/forgot-password`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'a@x.com' });
    request.flush({ message: 'ok' });
  });

  it('should POST the token and new password to the reset-password endpoint', () => {
    service.resetPassword('token-value', 'Abcdef1!').subscribe();

    const request = http.expectOne(`${authApi}/reset-password`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ token: 'token-value', newPassword: 'Abcdef1!' });
    request.flush({ message: 'ok' });
  });
});
