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
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LoginResponse } from '../types/dto/login-responseDTO.type';
import { environment } from '../../environments/environment';

const API_BASE = environment.apiBaseUrl;
const AUTH_PATHS = ['/user/auth/login', '/user/auth/register', '/user/auth/refresh'];

let refreshRequest$: Observable<LoginResponse> | null = null;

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
    catchError((refreshError) => {
      // Clear tokens only when the API rejected the refresh session; keep them
      // through network or 5xx errors so the next request can retry. No redirect
      // in either case.
      if (
        refreshError instanceof HttpErrorResponse &&
        (refreshError.status === 401 || refreshError.status === 403)
      ) {
        authService.clearTokens();
      }
      return throwError(() => refreshError);
    }),
    switchMap((tokens) => {
      authService.setAuthTokens(tokens.access_token, tokens.refresh_token);

      return next(withToken(request, tokens.access_token)).pipe(
        catchError((retryError: HttpErrorResponse) => {
          if (retryError.status === 401) {
            // Navigate once after a retry 401; if a concurrent retry already
            // cleared the session, clear storage without redirecting again.
            const hadSession = !!(authService.getToken() || authService.getRefreshToken());
            if (hadSession) {
              authService.clearAuthToken();
            } else {
              authService.clearTokens();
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
  if (!refreshRequest$) {
    const http = new HttpClient(backend);
    refreshRequest$ = http
      .post<LoginResponse>(`${API_BASE}/user/auth/refresh`, { refresh_token: refreshToken })
      .pipe(
        finalize(() => {
          refreshRequest$ = null;
        }),
        shareReplay(1)
      );
  }

  return refreshRequest$;
}
