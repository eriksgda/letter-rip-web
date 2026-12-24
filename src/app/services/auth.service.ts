import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
  GUEST_ACTIVE_SESSION_KEY,
  partialRowKey,
  safeSessionGet,
  safeSessionRemove
} from './game/game-session-storage';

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
  private readonly memoryTokens = new Map<string, string | null>();

  constructor(private router: Router) {
    this.migrateSessionTokens();
  }

  isAuthenticated(): boolean {
    return !this.isAccessTokenExpired() || this.isRefreshTokenValid();
  }

  setAuthTokens(access_token: string, refresh_token: string): void {
    const guestSessionId = safeSessionGet(GUEST_ACTIVE_SESSION_KEY);
    if (guestSessionId) {
      safeSessionRemove(partialRowKey(guestSessionId));
      safeSessionRemove(GUEST_ACTIVE_SESSION_KEY);
    }
    this.writeLocal(this.AUTH_ACCESS_TOKEN_KEY, access_token);
    this.writeLocal(this.AUTH_REFRESH_TOKEN_KEY, refresh_token);
    this.removeSessionTokens();
  }

  clearTokens(): void {
    this.removeLocal(this.AUTH_ACCESS_TOKEN_KEY);
    this.removeLocal(this.AUTH_REFRESH_TOKEN_KEY);
    this.removeSessionTokens();
  }

  clearAuthToken(): void {
    this.clearTokens();
    this.router.navigate(["/login"]);
  }

  getToken(): string | null {
    return this.readLocal(this.AUTH_ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.readLocal(this.AUTH_REFRESH_TOKEN_KEY);
  }

  isAccessTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) {
      return true;
    }

    const payload = this.decodeToken(token);
    if (!this.hasNumericExp(payload)) {
      return true;
    }

    return payload.exp! * 1000 <= Date.now() + 5_000;
  }

  isRefreshTokenValid(): boolean {
    const token = this.getRefreshToken();
    if (!token) {
      return false;
    }

    const payload = this.decodeToken(token);
    if (!this.hasNumericExp(payload)) {
      return false;
    }

    return payload.exp! * 1000 > Date.now();
  }

  getUsername(): string | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    const payload = this.decodeToken(token);
    return typeof payload?.username === 'string' && payload.username.length > 0
      ? payload.username
      : null;
  }

  private migrateSessionTokens(): void {
    this.migrateSessionToken(this.AUTH_ACCESS_TOKEN_KEY);
    this.migrateSessionToken(this.AUTH_REFRESH_TOKEN_KEY);
  }

  private migrateSessionToken(key: string): void {
    const sessionToken = safeSessionGet(key);
    if (sessionToken === null) {
      return;
    }

    if (this.readLocal(key) === null) {
      this.writeLocal(key, sessionToken);
    }
    safeSessionRemove(key);
  }

  private removeSessionTokens(): void {
    safeSessionRemove(this.AUTH_ACCESS_TOKEN_KEY);
    safeSessionRemove(this.AUTH_REFRESH_TOKEN_KEY);
  }

  private readLocal(key: string): string | null {
    if (this.memoryTokens.has(key)) {
      return this.memoryTokens.get(key) ?? null;
    }

    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeLocal(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
      this.memoryTokens.delete(key);
    } catch {
      this.memoryTokens.set(key, value);
    }
  }

  private removeLocal(key: string): void {
    this.memoryTokens.set(key, null);
    try {
      localStorage.removeItem(key);
      this.memoryTokens.delete(key);
    } catch {
      // keep the tombstone so a stale stored value stays unreadable
    }
  }

  private hasNumericExp(payload: TokenPayload | null): payload is TokenPayload & { exp: number } {
    return !!payload && typeof payload.exp === 'number' && Number.isFinite(payload.exp);
  }

  private decodeToken(token: string): TokenPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3 || !parts[1]) {
        return null;
      }

      const payloadBase64 = parts[1];
      const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(normalized.length + (4 - (normalized.length % 4)) % 4, '=');
      const parsed: unknown = JSON.parse(atob(padded));
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return null;
      }
      return parsed as TokenPayload;
    } catch {
      return null;
    }
  }
}
