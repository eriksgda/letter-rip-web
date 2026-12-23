import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environments/environment';

const API_BASE = environment.apiBaseUrl;
const REFRESH_URL = `${API_BASE}/user/auth/refresh`;

function makeToken(payload: Record<string, unknown>): string {
  const encode = (value: Record<string, unknown>) => btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: jasmine.SpyObj<Router>;

  const oldAccessToken = makeToken({ username: 'player', exp: Math.floor(Date.now() / 1000) + 3600 });
  const expiredAccessToken = makeToken({ username: 'player', exp: Math.floor(Date.now() / 1000) - 60 });
  const newAccessToken = makeToken({ username: 'player', exp: Math.floor(Date.now() / 1000) + 7200 });
  const refreshToken = 'refresh-token';
  const newRefreshToken = 'new-refresh-token';

  beforeEach(() => {
    sessionStorage.clear();
    router = jasmine.createSpyObj('Router', ['navigate']);
    router.navigate.and.resolveTo(true);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('returns a guest 401 without refreshing or navigating', () => {
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    const request = httpMock.expectOne(`${API_BASE}/game/active`);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(401);
    httpMock.expectNone(REFRESH_URL);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(authService.getToken()).toBeNull();
    expect(authService.getRefreshToken()).toBeNull();
  });

  it('does not refresh or navigate for an error endpoint even with a session', () => {
    authService.setAuthTokens(oldAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/error`).subscribe({ error: errorSpy });
    const request = httpMock.expectOne(`${API_BASE}/error`);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({ message: 'error' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    httpMock.expectNone(REFRESH_URL);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(authService.getToken()).toBe(oldAccessToken);
  });

  it('refreshes once on an authenticated 401 and retries with the new token', () => {
    authService.setAuthTokens(oldAccessToken, refreshToken);
    const nextSpy = jasmine.createSpy('next');
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ next: nextSpy, error: errorSpy });
    const firstRequest = httpMock.expectOne(`${API_BASE}/game/active`);
    expect(firstRequest.request.headers.get('Authorization')).toBe(`Bearer ${oldAccessToken}`);
    firstRequest.flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    const refreshRequest = httpMock.expectOne(REFRESH_URL);
    expect(refreshRequest.request.method).toBe('POST');
    expect(refreshRequest.request.body).toEqual({ refresh_token: refreshToken });
    refreshRequest.flush({ access_token: newAccessToken, refresh_token: newRefreshToken });

    const retryRequest = httpMock.expectOne(`${API_BASE}/game/active`);
    expect(retryRequest.request.headers.get('Authorization')).toBe(`Bearer ${newAccessToken}`);
    retryRequest.flush({ ok: true });

    expect(nextSpy).toHaveBeenCalledWith({ ok: true });
    expect(errorSpy).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(authService.getToken()).toBe(newAccessToken);
    expect(authService.getRefreshToken()).toBe(newRefreshToken);
  });

  it('refreshes before the request when the access token is expired', () => {
    authService.setAuthTokens(expiredAccessToken, refreshToken);
    const nextSpy = jasmine.createSpy('next');
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ next: nextSpy, error: errorSpy });

    const refreshRequest = httpMock.expectOne(REFRESH_URL);
    expect(refreshRequest.request.method).toBe('POST');
    expect(refreshRequest.request.body).toEqual({ refresh_token: refreshToken });
    expect(refreshRequest.request.headers.has('Authorization')).toBeFalse();
    refreshRequest.flush({ access_token: newAccessToken, refresh_token: newRefreshToken });

    const request = httpMock.expectOne(`${API_BASE}/game/active`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${newAccessToken}`);
    request.flush({ ok: true });

    expect(nextSpy).toHaveBeenCalledWith({ ok: true });
    expect(errorSpy).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(authService.getToken()).toBe(newAccessToken);
    expect(authService.getRefreshToken()).toBe(newRefreshToken);
  });

  it('clears tokens without navigating when the pre-emptive refresh is rejected with 401', () => {
    authService.setAuthTokens(expiredAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    httpMock.expectOne(REFRESH_URL)
      .flush({ message: 'refresh rejected' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(401);
    expect(authService.getToken()).toBeNull();
    expect(authService.getRefreshToken()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('clears tokens without navigating when the pre-emptive refresh is rejected with 403', () => {
    authService.setAuthTokens(expiredAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    httpMock.expectOne(REFRESH_URL)
      .flush({ message: 'forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(403);
    expect(authService.getToken()).toBeNull();
    expect(authService.getRefreshToken()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('keeps tokens and returns the error when the pre-emptive refresh fails with 500', () => {
    authService.setAuthTokens(expiredAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    httpMock.expectOne(REFRESH_URL)
      .flush({ message: 'server error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(500);
    expect(authService.getToken()).toBe(expiredAccessToken);
    expect(authService.getRefreshToken()).toBe(refreshToken);
    expect(router.navigate).not.toHaveBeenCalled();
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('keeps tokens and returns the error when the pre-emptive refresh hits a network error', () => {
    authService.setAuthTokens(expiredAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    const refreshRequest = httpMock.expectOne(REFRESH_URL);
    refreshRequest.error(new ProgressEvent('error'));

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(0);
    expect(authService.getToken()).toBe(expiredAccessToken);
    expect(authService.getRefreshToken()).toBe(refreshToken);
    expect(router.navigate).not.toHaveBeenCalled();
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('keeps tokens and does not retry when a refresh after an authenticated 401 fails with 500', () => {
    authService.setAuthTokens(oldAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    httpMock.expectOne(`${API_BASE}/game/active`)
      .flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(REFRESH_URL)
      .flush({ message: 'server error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(500);
    expect(authService.getToken()).toBe(oldAccessToken);
    expect(authService.getRefreshToken()).toBe(refreshToken);
    expect(router.navigate).not.toHaveBeenCalled();
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('clears tokens and navigates once when the retry also returns 401', () => {
    authService.setAuthTokens(oldAccessToken, refreshToken);
    const errorSpy = jasmine.createSpy('error');

    http.get(`${API_BASE}/game/active`).subscribe({ error: errorSpy });
    httpMock.expectOne(`${API_BASE}/game/active`)
      .flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(REFRESH_URL)
      .flush({ access_token: newAccessToken, refresh_token: newRefreshToken });

    const retryRequest = httpMock.expectOne(`${API_BASE}/game/active`);
    expect(retryRequest.request.headers.get('Authorization')).toBe(`Bearer ${newAccessToken}`);
    retryRequest.flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.calls.mostRecent().args[0].status).toBe(401);
    expect(authService.getToken()).toBeNull();
    expect(authService.getRefreshToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
    httpMock.expectNone(`${API_BASE}/game/active`);
  });

  it('shares a single refresh call across concurrent 401s', () => {
    authService.setAuthTokens(oldAccessToken, refreshToken);
    const firstNext = jasmine.createSpy('firstNext');
    const firstError = jasmine.createSpy('firstError');
    const secondNext = jasmine.createSpy('secondNext');
    const secondError = jasmine.createSpy('secondError');

    http.get(`${API_BASE}/game/active`).subscribe({ next: firstNext, error: firstError });
    http.get(`${API_BASE}/game/daily`).subscribe({ next: secondNext, error: secondError });

    httpMock.expectOne(`${API_BASE}/game/active`)
      .flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(`${API_BASE}/game/daily`)
      .flush({ message: 'unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    const refreshRequest = httpMock.expectOne(REFRESH_URL);
    refreshRequest.flush({ access_token: newAccessToken, refresh_token: newRefreshToken });

    const retriedActive = httpMock.expectOne(`${API_BASE}/game/active`);
    const retriedDaily = httpMock.expectOne(`${API_BASE}/game/daily`);
    expect(retriedActive.request.headers.get('Authorization')).toBe(`Bearer ${newAccessToken}`);
    expect(retriedDaily.request.headers.get('Authorization')).toBe(`Bearer ${newAccessToken}`);
    retriedActive.flush({ ok: 'active' });
    retriedDaily.flush({ ok: 'daily' });

    expect(firstNext).toHaveBeenCalledWith({ ok: 'active' });
    expect(secondNext).toHaveBeenCalledWith({ ok: 'daily' });
    expect(firstError).not.toHaveBeenCalled();
    expect(secondError).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
