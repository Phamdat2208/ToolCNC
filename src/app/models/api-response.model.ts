import { HttpContextToken, HttpErrorResponse } from '@angular/common/http';

export interface ApiResponse<T = unknown> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  errors?: Record<string, string> | null;
  timestamp?: string;
}

export type ApiErrorCategory =
  | 'NETWORK'
  | 'BUSINESS'
  | 'VALIDATION'
  | 'AUTH'
  | 'SYSTEM';

export interface ApiError {
  category: ApiErrorCategory;
  status: number;
  code: string;
  message: string;
  errors?: Record<string, string>;
  raw?: HttpErrorResponse;
}

export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

export const SILENT_ERROR_CODES: ReadonlySet<string> = new Set([
  'CONCURRENT_LOGIN_DETECTED',
]);

export function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as ApiResponse).success === 'boolean' &&
    'code' in value &&
    'data' in value
  );
}
