import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, map, throwError, TimeoutError } from 'rxjs';
import {
  ApiError,
  ApiErrorCategory,
  ApiResponse,
  isApiResponse,
  SILENT_ERROR_CODES,
  SKIP_ERROR_TOAST,
} from '../../models/api-response.model';
import { ToastService } from '../../services/toast.service';
import { isBackendApiRequest } from '../utils/api-url.util';

const NETWORK_TOAST_COOLDOWN_MS = 3000;
let lastNetworkToastAt = 0;

function showNetworkErrorToast(toastService: ToastService, message: string): void {
  const now = Date.now();
  if (now - lastNetworkToastAt >= NETWORK_TOAST_COOLDOWN_MS) {
    lastNetworkToastAt = now;
    toastService.showError(message);
  }
}

function resolveCategory(status: number, code: string): ApiErrorCategory {
  if (status === 0 || status === 502 || status === 503 || status === 504) {
    return 'NETWORK';
  }
  if (status === 401 || status === 403) {
    return 'AUTH';
  }
  if (code === 'VALIDATION_ERROR') {
    return 'VALIDATION';
  }
  if (status >= 400 && status < 500) {
    return 'BUSINESS';
  }
  return 'SYSTEM';
}

function buildNetworkError(raw?: HttpErrorResponse, isTimeout = false): ApiError {
  return {
    category: 'NETWORK',
    status: raw?.status ?? 0,
    code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
    message: isTimeout
      ? 'Kết nối tới máy chủ quá thời gian chờ. Vui lòng thử lại.'
      : 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.',
    raw,
  };
}

function normalizeHttpError(err: unknown): ApiError {
  if (err instanceof TimeoutError) {
    return buildNetworkError(undefined, true);
  }
  if (!(err instanceof HttpErrorResponse)) {
    return {
      category: 'SYSTEM',
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.',
    };
  }
  if (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504) {
    return buildNetworkError(err, false);
  }

  const body = err.error;
  if (isApiResponse(body)) {
    const validationDetail = body.errors?.['message'];
    const displayMessage =
      body.code === 'VALIDATION_ERROR' && validationDetail
        ? validationDetail
        : body.message || 'Yêu cầu thất bại';

    return {
      category: resolveCategory(err.status, body.code),
      status: err.status,
      code: body.code,
      message: displayMessage,
      errors: body.errors ?? undefined,
      raw: err,
    };
  }

  const legacyMessage =
    typeof body === 'object' && body !== null && 'message' in body
      ? String((body as { message: unknown }).message)
      : err.message || 'Đã xảy ra lỗi hệ thống';

  return {
    category: resolveCategory(err.status, 'UNKNOWN_ERROR'),
    status: err.status,
    code: 'UNKNOWN_ERROR',
    message: legacyMessage,
    raw: err,
  };
}

function handleErrorNotification(
  apiError: ApiError,
  skipToast: boolean,
  toastService: ToastService,
): void {
  if (apiError.category === 'NETWORK') {
    showNetworkErrorToast(toastService, apiError.message);
    return;
  }
  if (skipToast || SILENT_ERROR_CODES.has(apiError.code)) {
    return;
  }
  if (apiError.status === 401) {
    return;
  }
  if (apiError.category === 'SYSTEM') {
    console.error('[API System Error]', apiError.raw ?? apiError);
  }
  toastService.showError(apiError.message);
}

export const apiResponseInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isBackendApiRequest(req.url)) {
    return next(req);
  }

  const toastService = inject(ToastService);
  const skipToast = req.context.get(SKIP_ERROR_TOAST);

  return next(req).pipe(
    map((event) => {
      if (event instanceof HttpResponse && isApiResponse(event.body)) {
        const wrapper = event.body as ApiResponse<unknown>;
        if (!wrapper.success) {
          throw new HttpErrorResponse({
            error: wrapper,
            headers: event.headers,
            status: event.status,
            statusText: event.statusText,
            url: event.url ?? undefined,
          });
        }
        return event.clone({ body: wrapper.data });
      }
      return event;
    }),
    catchError((err: unknown) => {
      const apiError = normalizeHttpError(err);
      handleErrorNotification(apiError, skipToast, toastService);
      return throwError(() => apiError);
    }),
  );
};
