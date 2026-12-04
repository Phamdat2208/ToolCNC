import { HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Observable, switchMap, catchError, throwError, tap } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { TokenRefreshCoordinatorService } from '../../services/token-refresh-coordinator.service';
import { environment } from '../../../environments/environment';
import { isBackendApiRequest } from '../utils/api-url.util';

const REFRESH_URL = `${environment.apiUrl}/api/v1/auth/refresh`;

export const tokenRefreshInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const http = inject(HttpClient);
  const injector = inject(Injector);
  const coordinator = inject(TokenRefreshCoordinatorService);

  if (
    !isBackendApiRequest(req.url) ||
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh')
  ) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) {
        return throwError(() => error);
      }

      return coordinator
        .refresh(() =>
          http.post<{ token?: string }>(REFRESH_URL, {}, { withCredentials: true }),
        )
        .pipe(
          tap((token) => injector.get(AuthService).updateAccessToken(token)),
          switchMap((token) => next(cloneRequestWithToken(req, token))),
          catchError((refreshError) => {
            injector.get(AuthService).handleExpiredToken();
            return throwError(() => refreshError);
          }),
        );
    }),
  );
};

function cloneRequestWithToken(
  request: HttpRequest<unknown>,
  token: string,
): HttpRequest<unknown> {
  return request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}
