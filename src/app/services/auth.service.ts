import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { GUEST_ACTIVE_SESSION_KEY, partialRowKey } from './game/game-session-storage';

type TokenPayload = {
  username?: string;
  exp?: number;
};

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly AUTH_ACCESS_TOKEN_KEY = "auth-access-token";
  private readonly AUTH_REFRESH_TOKEN_KEY = "auth-refresh-token";

  constructor(private router: Router) { }

  isAuthenticated(): boolean {
    const accessToken = this.getToken();
    const refreshToken = this.getRefreshToken();

    if (!accessToken && !refreshToken) {
      return false;
    }

    if (accessToken && !this.isAccessTokenExpired()) {
      return true;
    }

    return !!refreshToken;
  }

  setAuthTokens(access_token: string, refresh_token: string): void {
    const guestSessionId = sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY);
    if (guestSessionId) {
      sessionStorage.removeItem(partialRowKey(guestSessionId));
      sessionStorage.removeItem(GUEST_ACTIVE_SESSION_KEY);
    }
    sessionStorage.setItem(this.AUTH_ACCESS_TOKEN_KEY, access_token);
    sessionStorage.setItem(this.AUTH_REFRESH_TOKEN_KEY, refresh_token);
  }

  clearTokens(): void {
    sessionStorage.removeItem(this.AUTH_ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(this.AUTH_REFRESH_TOKEN_KEY);
  }

  clearAuthToken(): void {
    this.clearTokens();
    this.router.navigate(["/login"]);
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.AUTH_ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem(this.AUTH_REFRESH_TOKEN_KEY);
  }

  isAccessTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) {
      return true;
    }

    const payload = this.decodeToken(token);
    if (!payload?.exp) {
      return false;
    }

    return payload.exp * 1000 <= Date.now() + 5_000;
  }

  getUsername(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    const payload = this.decodeToken(token);
    return payload?.username || null;
  }

  private decodeToken(token: string): TokenPayload | null {
    try {
      const payloadBase64 = token.split('.')[1];
      if (!payloadBase64) {
        return null;
      }

      const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(normalized.length + (4 - (normalized.length % 4)) % 4, '=');
      return JSON.parse(atob(padded));
    } catch (error) {
      console.error("Erro ao decodificar o token:", error);
      return null;
    }
  }
}
