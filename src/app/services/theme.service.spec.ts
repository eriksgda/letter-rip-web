import { TestBed } from '@angular/core/testing';

import { THEME_STORAGE_KEY, ThemePreference, ThemeService } from './theme.service';

type ChangeListener = (event: MediaQueryListEvent) => void;

class MockMediaQueryList {
  matches: boolean;
  media = '(prefers-color-scheme: dark)';
  onchange: ChangeListener | null = null;
  private readonly listeners: ChangeListener[] = [];

  constructor(matches: boolean) {
    this.matches = matches;
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    if (type === 'change') {
      this.listeners.push(listener as ChangeListener);
    }
  }

  removeEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
    const index = this.listeners.indexOf(listener as ChangeListener);
    if (type === 'change' && index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  addListener(listener: ChangeListener): void {
    this.listeners.push(listener);
  }

  removeListener(listener: ChangeListener): void {
    const index = this.listeners.indexOf(listener);
    if (index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  dispatchEvent(): boolean {
    return true;
  }

  setMatches(matches: boolean): void {
    this.matches = matches;
    const event = { matches, media: this.media } as MediaQueryListEvent;
    this.listeners.forEach((listener) => listener(event));
    this.onchange?.(event);
  }
}

describe('ThemeService', () => {
  let originalMatchMedia: typeof window.matchMedia;
  let meta: HTMLMetaElement;
  let media: MockMediaQueryList;
  let service: ThemeService | null = null;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    originalMatchMedia = window.matchMedia;
    meta = document.querySelector('meta[name="theme-color"]') ?? document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', '#F7F2E8');
    if (!meta.parentElement) {
      document.head.appendChild(meta);
    }
  });

  afterEach(() => {
    service?.ngOnDestroy();
    service = null;
    TestBed.resetTestingModule();
    window.matchMedia = originalMatchMedia;
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    meta.setAttribute('content', '#F7F2E8');
  });

  function createService(prefersDark: boolean): ThemeService {
    media = new MockMediaQueryList(prefersDark);
    window.matchMedia = ((query: string) => {
      expect(query).toBe('(prefers-color-scheme: dark)');
      return media as unknown as MediaQueryList;
    }) as typeof window.matchMedia;
    service = TestBed.inject(ThemeService);
    return service;
  }

  function expectApplied(theme: 'light' | 'dark'): void {
    expect(document.documentElement.getAttribute('data-theme')).toBe(theme);
    expect(meta.getAttribute('content')).toBe(theme === 'dark' ? '#14110F' : '#F7F2E8');
  }

  it('defaults to system and follows a light device setting', () => {
    const service = createService(false);

    expect(service.preference()).toBe('system');
    expect(service.resolvedTheme()).toBe('light');
    expect(service.modeKey).toBe('theme.system');
    expect(service.iconName).toBe('monitor');
    expectApplied('light');
  });

  it('defaults to system and follows a dark device setting', () => {
    const service = createService(true);

    expect(service.preference()).toBe('system');
    expect(service.resolvedTheme()).toBe('dark');
    expectApplied('dark');
  });

  it('applies a stored light preference over a dark device setting', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');

    const service = createService(true);

    expect(service.preference()).toBe('light');
    expect(service.resolvedTheme()).toBe('light');
    expectApplied('light');
  });

  it('applies a stored dark preference over a light device setting', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const service = createService(false);

    expect(service.preference()).toBe('dark');
    expect(service.resolvedTheme()).toBe('dark');
    expectApplied('dark');
  });

  it('falls back to system for an invalid stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    const service = createService(true);

    expect(service.preference()).toBe('system');
    expect(service.resolvedTheme()).toBe('dark');
    expectApplied('dark');
  });

  it('persists and applies explicit preferences immediately', () => {
    const service = createService(false);

    service.setPreference('dark');

    expect(service.preference()).toBe('dark');
    expect(service.resolvedTheme()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(service.iconName).toBe('moon');
    expectApplied('dark');

    service.setPreference('light');

    expect(service.preference()).toBe('light');
    expect(service.resolvedTheme()).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(service.iconName).toBe('sun');
    expectApplied('light');
  });

  it('cycles system, light, dark, then back to system', () => {
    const service = createService(false);
    const expected: ThemePreference[] = ['light', 'dark', 'system'];

    expected.forEach((preference) => {
      service.cycle();
      expect(service.preference()).toBe(preference);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(preference);
    });

    expect(service.resolvedTheme()).toBe('light');
    expectApplied('light');
  });

  it('updates on system changes only while preference is system', () => {
    const service = createService(false);
    expectApplied('light');

    media.setMatches(true);
    expect(service.resolvedTheme()).toBe('dark');
    expectApplied('dark');

    service.setPreference('light');
    media.setMatches(false);
    media.setMatches(true);
    expect(service.resolvedTheme()).toBe('light');
    expectApplied('light');

    service.setPreference('system');
    expect(service.resolvedTheme()).toBe('dark');
    expectApplied('dark');

    media.setMatches(false);
    expect(service.resolvedTheme()).toBe('light');
    expectApplied('light');
  });

  it('syncs valid theme changes from another tab and ignores invalid values', () => {
    const theme = createService(false);

    window.dispatchEvent(new StorageEvent('storage', {
      key: THEME_STORAGE_KEY,
      newValue: 'dark'
    }));
    expect(theme.preference()).toBe('dark');
    expectApplied('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    window.dispatchEvent(new StorageEvent('storage', {
      key: 'unrelated-key',
      newValue: 'light'
    }));
    expect(theme.preference()).toBe('dark');
    expectApplied('dark');

    window.dispatchEvent(new StorageEvent('storage', {
      key: THEME_STORAGE_KEY,
      newValue: 'sepia'
    }));
    expect(theme.preference()).toBe('dark');
    expectApplied('dark');

    window.dispatchEvent(new StorageEvent('storage', {
      key: THEME_STORAGE_KEY,
      newValue: 'light'
    }));
    expect(theme.preference()).toBe('light');
    expectApplied('light');
  });

  it('resets to system when another tab removes the theme preference', () => {
    const theme = createService(false);

    window.dispatchEvent(new StorageEvent('storage', {
      key: THEME_STORAGE_KEY,
      newValue: 'dark'
    }));
    expect(theme.preference()).toBe('dark');
    expectApplied('dark');

    window.dispatchEvent(new StorageEvent('storage', {
      key: THEME_STORAGE_KEY,
      newValue: null
    }));
    expect(theme.preference()).toBe('system');
    expectApplied('light');
  });

  it('resets to system when another tab clears localStorage', () => {
    const theme = createService(false);
    theme.setPreference('dark');
    expect(theme.preference()).toBe('dark');
    expectApplied('dark');

    window.dispatchEvent(new StorageEvent('storage', {
      key: null,
      newValue: null
    }));

    expect(theme.preference()).toBe('system');
    expectApplied('light');
  });

  it('works when localStorage throws', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');

    const service = createService(false);
    expect(service.preference()).toBe('system');

    expect(() => service.setPreference('dark')).not.toThrow();
    expect(service.preference()).toBe('dark');
    expectApplied('dark');
  });
});
