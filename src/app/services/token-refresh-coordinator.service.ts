import { Injectable } from '@angular/core';
import { defer, finalize, map, Observable, shareReplay } from 'rxjs';

/**
 * Shares one refresh request between the interceptor and the scheduled refresh.
 */
@Injectable({ providedIn: 'root' })
export class TokenRefreshCoordinatorService {
  private refreshInFlight$: Observable<string> | null = null;

  refresh(refreshRequest: () => Observable<{ token?: string }>): Observable<string> {
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = defer(refreshRequest).pipe(
        map((response) => {
          if (!response?.token) {
            throw new Error('Refresh response did not contain an access token');
          }
          return response.token;
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.refreshInFlight$;
  }
}