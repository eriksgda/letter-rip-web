import { HttpBackend, HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LoginResponse } from '../types/dto/login-responseDTO.type';

const API_BASE = 'http://localhost:8080';
const AUTH_PATHS = ['/user/auth/login', '/user/auth/register', '/user/auth/refresh'];

let refreshRequest$: Observable<LoginResponse> | null = null;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authService = inject(AuthService);
  const backend = inject(HttpBackend);

  if (AUTH_PATHS.some((path) => request.url.includes(path))) {
    return next(request);
  }

  const accessToken = authService.getToken();
  const refreshToken = authService.getRefreshToken();

  const mustRefresh = !!refreshToken && (!accessToken || authService.isAccessTokenExpired());

  if (mustRefresh) {
    return refreshTokens(authService, backend, refreshToken!).pipe(
      switchMap((tokens) => {
        authService.setAuthTokens(tokens.access_token, tokens.refresh_token);
        return next(withToken(request, tokens.access_token));
      }),
      catchError((error) => {
        authService.clearAuthToken();
        return throwError(() => error);
      })
    );
  }

  const authenticatedRequest = accessToken ? withToken(request, accessToken) : request;

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !refreshToken) {
        if (error.status === 401) {
          authService.clearAuthToken();
        }
        return throwError(() => error);
      }

      return refreshTokens(authService, backend, refreshToken).pipe(
        switchMap((tokens) => {
          authService.setAuthTokens(tokens.access_token, tokens.refresh_token);
          return next(withToken(request, tokens.access_token));
        }),
        catchError((refreshError) => {
          authService.clearAuthToken();
          return throwError(() => refreshError);
        })
      );
    })
  );
};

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
