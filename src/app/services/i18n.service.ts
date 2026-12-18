import { Injectable, signal } from '@angular/core';
import en from '../../assets/i18n/en.json';
import pt from '../../assets/i18n/pt.json';

export type Language = 'en' | 'pt';

const RESOURCES: Record<Language, Record<string, string>> = {
  en: en as Record<string, string>,
  pt: pt as Record<string, string>
};

const STORAGE_KEY = 'letter-rip-language';

@Injectable({
  providedIn: 'root'
})
export class I18nService {
  readonly language = signal<Language>(this.getInitialLanguage());

  constructor() {
    this.applyDocumentLanguage();
  }

  t(key: string): string {
    const lang = this.language();
    return RESOURCES[lang][key] ?? RESOURCES.en[key] ?? key;
  }

  setLanguage(language: Language): void {
    this.language.set(language);
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
    this.applyDocumentLanguage();
  }

  toggleLanguage(): void {
    this.setLanguage(this.language() === 'en' ? 'pt' : 'en');
  }

  private getInitialLanguage(): Language {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'en' || stored === 'pt') {
        return stored;
      }
    } catch {
      // ignore storage errors
    }

    const browserLanguage = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en';
    return browserLanguage.startsWith('pt') ? 'pt' : 'en';
  }

  private applyDocumentLanguage(): void {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = this.language() === 'pt' ? 'pt-BR' : 'en';
    }
  }
}
