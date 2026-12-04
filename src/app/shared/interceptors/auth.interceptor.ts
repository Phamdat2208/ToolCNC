import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { StorageSecurityService } from '../../services/storage-security.service';
import { isBackendApiRequest } from '../utils/api-url.util';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isBackendApiRequest(req.url)) {
    return next(req);
  }
  const injector = inject(Injector);
  const storage = inject(StorageSecurityService);

  // Decrypt the token before attaching to the request header
  const token = storage.getItem('tool_cnc_auth_token');

  // Clone the request to add the new header
  let authReq = req;
  if (token) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Skip 401 cho /auth/login và /auth/refresh - tokenRefreshInterceptor sẽ xử lý refresh
      if (error.status === 401 && !req.url.includes('/auth/login') && !req.url.includes('/auth/refresh')) {
        injector.get(AuthService).handleExpiredToken();
      }
      return throwError(() => error);
    })
  );
};
