import { Observable, of, Subject, throwError } from 'rxjs';
import { TokenRefreshCoordinatorService } from './token-refresh-coordinator.service';

describe('TokenRefreshCoordinatorService', () => {
  let coordinator: TokenRefreshCoordinatorService;

  beforeEach(() => {
    coordinator = new TokenRefreshCoordinatorService();
  });

  it('shares one in-flight refresh result with concurrent callers', () => {
    const response = new Subject<{ token?: string }>();
    const refreshRequest = jasmine
      .createSpy('refreshRequest')
      .and.returnValue(response as Observable<{ token?: string }>);
    const firstResult: string[] = [];
    const secondResult: string[] = [];

    coordinator.refresh(refreshRequest).subscribe((token) => firstResult.push(token));
    coordinator.refresh(refreshRequest).subscribe((token) => secondResult.push(token));

    expect(refreshRequest).toHaveBeenCalledTimes(1);
    response.next({ token: 'new-access-token' });
    response.complete();

    expect(firstResult).toEqual(['new-access-token']);
    expect(secondResult).toEqual(['new-access-token']);
  });

  it('allows another refresh after the previous request fails', () => {
    const failure = new Error('refresh failed');
    let receivedError: unknown;

    coordinator
      .refresh(() => throwError(() => failure))
      .subscribe({ error: (error) => (receivedError = error) });

    let nextToken: string | undefined;
    coordinator
      .refresh(() => of({ token: 'recovered-token' }))
      .subscribe((token) => (nextToken = token));

    expect(receivedError).toBe(failure);
    expect(nextToken).toBe('recovered-token');
  });
});
