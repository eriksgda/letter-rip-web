import { Injectable, signal } from '@angular/core';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'letter-rip-theme';
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';
const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#F7F2E8',
  dark: '#14110F'
};

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly preference = signal<ThemePreference>(this.getInitialPreference());
  private readonly mediaQuery: MediaQueryList | null = this.getMediaQuery();
  readonly resolvedTheme = signal<ResolvedTheme>(this.resolveTheme(this.preference()));
  private readonly mediaListener = (): void => {
    if (this.preference() === 'system') {
      this.applyTheme();
    }
  };

  constructor() {
    this.applyTheme();
    this.listenForSystemChanges();
  }

  get modeKey(): string {
    return `theme.${this.preference()}`;
  }

  get iconName(): 'sun' | 'moon' | 'monitor' {
    if (this.preference() === 'light') return 'sun';
    if (this.preference() === 'dark') return 'moon';
    return 'monitor';
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // ignore storage errors
    }
    this.applyTheme();
  }

  cycle(): void {
    const next: Record<ThemePreference, ThemePreference> = {
      system: 'light',
      light: 'dark',
      dark: 'system'
    };
    this.setPreference(next[this.preference()]);
  }

  private getInitialPreference(): ThemePreference {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'system' || stored === 'light' || stored === 'dark') {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
    return 'system';
  }

  private getMediaQuery(): MediaQueryList | null {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia(DARK_MEDIA_QUERY);
    }
    return null;
  }

  private resolveTheme(preference: ThemePreference): ResolvedTheme {
    if (preference === 'light' || preference === 'dark') {
      return preference;
    }
    return this.mediaQuery?.matches ? 'dark' : 'light';
  }

  private listenForSystemChanges(): void {
    if (!this.mediaQuery) return;
    if (typeof this.mediaQuery.addEventListener === 'function') {
      this.mediaQuery.addEventListener('change', this.mediaListener);
    } else if (typeof this.mediaQuery.addListener === 'function') {
      this.mediaQuery.addListener(this.mediaListener);
    }
  }

  private applyTheme(): void {
    const resolved = this.resolveTheme(this.preference());
    this.resolvedTheme.set(resolved);

    if (typeof document === 'undefined') return;

    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[resolved]);
    }
  }
}
