import { Injectable } from '@angular/core';
import { GameResponseDTO } from '../types/dto/game-responseDTO.type';
import { I18nService } from './i18n.service';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export interface ShareResultOptions {
  result: GameResponseDTO;
  grid: string[];
  dailyChallengeNumber?: number | null;
  url?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ShareService {

  constructor(private i18n: I18nService) { }

  buildResultText(options: ShareResultOptions): string {
    const result = options.result;
    const wordLength = result.word?.length || result.guesses?.length || 0;
    const header = ['Letter Rip'];

    if (result.mode === 'DAILY') {
      if (options.dailyChallengeNumber != null) {
        header[0] = `Letter Rip #${options.dailyChallengeNumber}`;
      }
    } else {
      header.push(this.i18n.t('share.freePlay'));
    }

    header.push(`${wordLength} ${this.i18n.t('share.letters')}`);
    header.push(`${result.tries}/${wordLength}`);

    const lines = [header.join(' · ')];
    if (options.grid.length > 0) {
      lines.push('', ...options.grid);
    }

    const url = options.url ?? this.siteUrl();
    if (url) {
      lines.push('', url);
    }

    return lines.join('\n');
  }

  async shareResult(options: ShareResultOptions): Promise<ShareOutcome> {
    return this.shareText(this.buildResultText(options));
  }

  async shareText(text: string): Promise<ShareOutcome> {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Letter Rip', text });
        return 'shared';
      } catch (error) {
        const name = (error as { name?: string } | null)?.name;
        if (name === 'AbortError') {
          return 'cancelled';
        }
      }
    }

    return this.copyText(text);
  }

  private async copyText(text: string): Promise<ShareOutcome> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return 'copied';
      } catch {
        // Fall back to the legacy copy command below.
      }
    }

    if (typeof document === 'undefined') {
      return 'failed';
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '0';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied ? 'copied' : 'failed';
    } catch {
      return 'failed';
    }
  }

  private siteUrl(): string {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return '';
  }
}
