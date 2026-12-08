import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { catchError, map, throwError } from 'rxjs';
import { MaskingUtil } from '../utils/masking.util';

/**
 * Interceptor tự động giải mã dữ liệu API public khi chạy ở môi trường Production.
 */
export const maskingInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    map((event) => {
      if (event instanceof HttpResponse && MaskingUtil.shouldDecode(event.body)) {
        const decodedBody = MaskingUtil.decodeData(event.body as string);
        return event.clone({ body: decodedBody });
      }
      return event;
    }),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && MaskingUtil.shouldDecode(error.error)) {
        const decodedError = MaskingUtil.decodeData(error.error as string);
        return throwError(
          () =>
            new HttpErrorResponse({
              error: decodedError,
              headers: error.headers,
              status: error.status,
              statusText: error.statusText,
              url: error.url ?? undefined,
            }),
        );
      }
      return throwError(() => error);
    }),
  );
};
