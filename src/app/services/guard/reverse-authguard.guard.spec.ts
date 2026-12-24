import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { reverseAuthguardGuard } from './reverse-authguard.guard';
import { provideTestRouter } from '../../testing/test-providers';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, makeTokenWithExp } from '../../testing/auth-test-utils';

describe('reverseAuthguardGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
      TestBed.runInInjectionContext(() => reverseAuthguardGuard(...guardParameters));
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTestRouter()]
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('allows guests without tokens', () => {
    expect(executeGuard({} as never, {} as never)).toBeTrue();
  });

  it('allows visitors whose tokens are malformed or expired', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'not-a-jwt');
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(-60));

    expect(executeGuard({} as never, {} as never)).toBeTrue();
  });

  it('sends authenticated visitors to /game', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(3600));
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(3600));

    const result = executeGuard({} as never, {} as never) as UrlTree;

    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result)).toBe('/game');
  });

  it('sends visitors with a valid refresh token to /game', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(-60));
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(3600));

    const result = executeGuard({} as never, {} as never) as UrlTree;

    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result)).toBe('/game');
  });
});
