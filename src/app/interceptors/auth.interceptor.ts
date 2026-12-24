import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LoginResponse } from '../types/dto/login-responseDTO.type';
import { environment } from '../../environments/environment';

const API_BASE = environment.apiBaseUrl;
const AUTH_PATHS = ['/user/auth/login', '/user/auth/register', '/user/auth/refresh'];

let refreshRequest$: Observable<LoginResponse> | null = null;
let refreshRequestToken: string | null = null;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const backend = inject(HttpBackend);

  if (isAuthOrErrorRequest(request.url)) {
    return next(request);
  }

  const accessToken = authService.getToken();
  const refreshToken = authService.getRefreshToken();

  const mustRefresh = !!refreshToken && (!accessToken || authService.isAccessTokenExpired());

  if (mustRefresh) {
    return refreshAndRetry(request, next, authService, backend, refreshToken!);
  }

  const authenticatedRequest = accessToken ? withToken(request, accessToken) : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      // When a refresh token exists, requests reaching this handler already
      // carry Authorization (missing/expired access tokens refresh before the
      // request is sent), so the header guard is defensive; guests lack a
      // refresh token and return the error as-is.
      if (
        error.status !== 401 ||
        !refreshToken ||
        !authenticatedRequest.headers.has('Authorization')
      ) {
        return throwError(() => error);
      }

      return refreshAndRetry(request, next, authService, backend, refreshToken);
    })
  );
};

function isAuthOrErrorRequest(url: string): boolean {
  if (AUTH_PATHS.some((path) => url.includes(path))) {
    return true;
  }

  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path.endsWith('/error');
}

function refreshAndRetry(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: AuthService,
  backend: HttpBackend,
  refreshToken: string
): Observable<HttpEvent<unknown>> {
  return refreshTokens(authService, backend, refreshToken).pipe(
    switchMap((tokens) => {
      return next(withToken(request, tokens.access_token)).pipe(
        catchError((retryError: HttpErrorResponse) => {
          if (retryError.status === 401) {
            // Clear and navigate once only while this retried session is still
            // current. A late 401 after logout or a new login must not wipe or
            // redirect the replacement session.
            const sameSession = authService.getToken() === tokens.access_token
              && authService.getRefreshToken() === tokens.refresh_token;
            if (sameSession) {
              authService.clearAuthToken();
            }
          }
          return throwError(() => retryError);
        })
      );
    })
  );
}

function withToken(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

function refreshTokens(
  authService: AuthService,
  backend: HttpBackend,
  refreshToken: string
): Observable<LoginResponse> {
  if (refreshRequest$ && refreshRequestToken === refreshToken) {
    return refreshRequest$;
  }

  const http = new HttpClient(backend);
  let shared$: Observable<LoginResponse>;
  const source$ = http
    .post<LoginResponse>(`${API_BASE}/user/auth/refresh`, { refresh_token: refreshToken })
    .pipe(
      catchError((refreshError) => {
        // Clear only when the API rejected the current session and it has not
        // already been replaced or cleared (for example by logout). Network or
        // 5xx failures keep the tokens so the next request can retry.
        if (
          refreshError instanceof HttpErrorResponse &&
          (refreshError.status === 401 || refreshError.status === 403) &&
          authService.getRefreshToken() === refreshToken
        ) {
          authService.clearAuthToken();
        }
        return throwError(() => refreshError);
      }),
      switchMap((tokens) => {
        if (authService.getRefreshToken() !== refreshToken) {
          return throwError(() => new Error('Session changed during token refresh'));
        }
        authService.setAuthTokens(tokens.access_token, tokens.refresh_token);
        return of(tokens);
      }),
      finalize(() => {
        if (refreshRequest$ === shared$) {
          refreshRequest$ = null;
          refreshRequestToken = null;
        }
      }),
      shareReplay(1)
    );
  shared$ = source$;
  refreshRequest$ = shared$;
  refreshRequestToken = refreshToken;
  return shared$;
}
