import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';
import { GUEST_ACTIVE_SESSION_KEY, partialRowKey } from './game/game-session-storage';
import { provideTestRouter } from '../testing/test-providers';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  makeToken,
  makeTokenWithExp
} from '../testing/auth-test-utils';

describe('AuthService', () => {
  let service: AuthService;

  const validAccess = () => makeTokenWithExp(3600, { tokenType: 'access' });
  const validRefresh = () => makeTokenWithExp(7200, { tokenType: 'refresh' });
  const expiredAccess = () => makeTokenWithExp(-60, { tokenType: 'access' });
  const expiredRefresh = () => makeTokenWithExp(-60, { tokenType: 'refresh' });

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTestRouter()]
    });
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  function createService(): AuthService {
    service = TestBed.inject(AuthService);
    return service;
  }

  it('stores tokens in localStorage and removes them from sessionStorage', () => {
    createService();
    sessionStorage.setItem(ACCESS_TOKEN_KEY, 'legacy-access');
    sessionStorage.setItem(REFRESH_TOKEN_KEY, 'legacy-refresh');

    service.setAuthTokens('access-token', 'refresh-token');

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('access-token');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-token');
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('clears guest session keys when auth tokens are set', () => {
    createService();
    sessionStorage.setItem(GUEST_ACTIVE_SESSION_KEY, 'guest-session');
    sessionStorage.setItem(partialRowKey('guest-session'), '{"chars":["a"]}');
    sessionStorage.setItem('unrelated', 'keep');

    service.setAuthTokens('access-token', 'refresh-token');

    expect(sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY)).toBeNull();
    expect(sessionStorage.getItem(partialRowKey('guest-session'))).toBeNull();
    expect(sessionStorage.getItem('unrelated')).toBe('keep');
  });

  it('migrates legacy tokens from sessionStorage once on creation', () => {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, 'legacy-access');
    sessionStorage.setItem(REFRESH_TOKEN_KEY, 'legacy-refresh');

    createService();

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('legacy-access');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('legacy-refresh');
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('keeps existing localStorage tokens and removes leftover sessionStorage copies', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'current-access');
    sessionStorage.setItem(ACCESS_TOKEN_KEY, 'legacy-access');
    sessionStorage.setItem(REFRESH_TOKEN_KEY, 'legacy-refresh');

    createService();

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('current-access');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('legacy-refresh');
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('reads persisted tokens from localStorage in a new service instance', () => {
    const accessToken = validAccess();
    createService();
    service.setAuthTokens(accessToken, validRefresh());

    const reopened = new AuthService(TestBed.inject(Router));

    expect(reopened.getToken()).toBe(accessToken);
    expect(reopened.getRefreshToken()).toBe(service.getRefreshToken());
    expect(reopened.isAuthenticated()).toBeTrue();
  });

  it('clears token keys from both storages without touching other keys', () => {
    createService();
    localStorage.setItem(ACCESS_TOKEN_KEY, 'access-token');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh-token');
    localStorage.setItem('letter-rip-language', 'pt');
    sessionStorage.setItem(ACCESS_TOKEN_KEY, 'legacy-access');
    sessionStorage.setItem(REFRESH_TOKEN_KEY, 'legacy-refresh');
    sessionStorage.setItem(GUEST_ACTIVE_SESSION_KEY, 'guest-session');

    service.clearTokens();

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem('letter-rip-language')).toBe('pt');
    expect(sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY)).toBe('guest-session');
  });

  it('accepts a valid unexpired access token', () => {
    createService();
    service.setAuthTokens(validAccess(), validRefresh());

    expect(service.isAccessTokenExpired()).toBeFalse();
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('accepts an expired access token when the refresh token is valid', () => {
    createService();
    service.setAuthTokens(expiredAccess(), validRefresh());

    expect(service.isAccessTokenExpired()).toBeTrue();
    expect(service.isRefreshTokenValid()).toBeTrue();
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('rejects missing, expired or malformed refresh tokens', () => {
    createService();

    expect(service.isAuthenticated()).toBeFalse();

    service.setAuthTokens(expiredAccess(), expiredRefresh());
    expect(service.isAuthenticated()).toBeFalse();

    service.setAuthTokens(expiredAccess(), 'not-a-jwt');
    expect(service.isAuthenticated()).toBeFalse();

    service.setAuthTokens(expiredAccess(), makeToken('not-an-object'));
    expect(service.isAuthenticated()).toBeFalse();

    service.setAuthTokens(expiredAccess(), makeToken(['array']));
    expect(service.isAuthenticated()).toBeFalse();

    service.setAuthTokens(expiredAccess(), makeToken({ username: 'player' }));
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('treats malformed, non-object and exp-less access tokens as expired', () => {
    createService();

    expect(service.isAccessTokenExpired()).toBeTrue();

    localStorage.setItem(ACCESS_TOKEN_KEY, 'not-a-jwt');
    expect(service.isAccessTokenExpired()).toBeTrue();

    localStorage.setItem(ACCESS_TOKEN_KEY, makeToken('string-payload'));
    expect(service.isAccessTokenExpired()).toBeTrue();

    localStorage.setItem(ACCESS_TOKEN_KEY, makeToken([1, 2, 3]));
    expect(service.isAccessTokenExpired()).toBeTrue();

    localStorage.setItem(ACCESS_TOKEN_KEY, makeToken({ username: 'player' }));
    expect(service.isAccessTokenExpired()).toBeTrue();
    expect(service.isAuthenticated()).toBeFalse();

    localStorage.setItem(ACCESS_TOKEN_KEY, makeToken({ username: 'player', exp: '9999999999' }));
    expect(service.isAccessTokenExpired()).toBeTrue();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('treats an access token within the expiry leeway as expired', () => {
    createService();
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(2));

    expect(service.isAccessTokenExpired()).toBeTrue();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('extracts the username from a valid payload and returns null for invalid tokens', () => {
    createService();
    localStorage.setItem(ACCESS_TOKEN_KEY, makeToken({ username: 'erik', exp: Math.floor(Date.now() / 1000) + 3600 }));

    expect(service.getUsername()).toBe('erik');

    localStorage.setItem(ACCESS_TOKEN_KEY, 'broken');
    expect(service.getUsername()).toBeNull();
  });

  it('keeps memory tokens authoritative when reads work but writes and removals throw', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'stale-access');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'stale-refresh');
    spyOn(Storage.prototype, 'setItem').and.throwError('quota');
    spyOn(Storage.prototype, 'removeItem').and.throwError('blocked');

    createService();
    expect(service.getToken()).toBe('stale-access');

    const accessToken = validAccess();
    const refreshToken = validRefresh();
    service.setAuthTokens(accessToken, refreshToken);

    expect(service.getToken()).toBe(accessToken);
    expect(service.getRefreshToken()).toBe(refreshToken);
    expect(service.isAuthenticated()).toBeTrue();

    service.clearTokens();

    expect(service.getToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('does not crash when storage access throws', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'removeItem').and.throwError('blocked');

    expect(() => createService()).not.toThrow();
    expect(() => service.setAuthTokens(validAccess(), validRefresh())).not.toThrow();
    expect(service.getToken()).toBeTruthy();
    expect(service.isAuthenticated()).toBeTrue();

    expect(() => service.clearTokens()).not.toThrow();
    expect(service.getToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
  });
});
