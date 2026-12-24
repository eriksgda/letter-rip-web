import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { authguardGuard } from './authguard.guard';
import { provideTestRouter } from '../../testing/test-providers';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, makeTokenWithExp } from '../../testing/auth-test-utils';

describe('authguardGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
      TestBed.runInInjectionContext(() => authguardGuard(...guardParameters));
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

  it('allows authenticated visitors with a valid access token', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(3600));

    expect(executeGuard({} as never, {} as never)).toBeTrue();
  });

  it('allows visitors with an expired access token and a valid refresh token', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(-60));
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(3600));

    expect(executeGuard({} as never, {} as never)).toBeTrue();
  });

  it('sends guests without tokens to /login', () => {
    const result = executeGuard({} as never, {} as never) as UrlTree;

    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result)).toBe('/login');
  });

  it('sends visitors with expired or malformed tokens to /login', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'not-a-jwt');
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(-60));
    let result = executeGuard({} as never, {} as never) as UrlTree;
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result)).toBe('/login');

    localStorage.setItem(REFRESH_TOKEN_KEY, 'malformed-refresh');
    result = executeGuard({} as never, {} as never) as UrlTree;
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result)).toBe('/login');
  });
});
