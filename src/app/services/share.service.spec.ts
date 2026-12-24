import { TestBed } from '@angular/core/testing';

import { ShareService } from './share.service';
import { I18nService } from './i18n.service';
import { GameResponseDTO } from '../types/dto/game-responseDTO.type';

describe('ShareService', () => {
  let service: ShareService;
  let i18n: I18nService;
  let restorers: (() => void)[] = [];

  const result: GameResponseDTO = {
    id: 'game-1',
    word: 'casa',
    points: 50,
    status: 'WIN',
    tries: 2,
    guesses: ['casa', 'casa'],
    playedIn: '2026-12-23T10:00:00'
  };

  beforeEach(() => {
    localStorage.clear();
    restorers = [];
    TestBed.configureTestingModule({});
    i18n = TestBed.inject(I18nService);
    i18n.setLanguage('en');
    service = TestBed.inject(ShareService);
  });

  afterEach(() => {
    restorers.reverse().forEach((restore) => restore());
    localStorage.clear();
  });

  function overrideNavigator(name: string, value: unknown): void {
    const ownDescriptor = Object.getOwnPropertyDescriptor(navigator, name);
    const prototypeDescriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(navigator), name);
    Object.defineProperty(navigator, name, {
      value,
      configurable: true,
      writable: true
    });
    restorers.push(() => {
      const descriptor = ownDescriptor ?? prototypeDescriptor;
      if (ownDescriptor) {
        Object.defineProperty(navigator, name, ownDescriptor);
      } else if (descriptor) {
        Object.defineProperty(navigator, name, descriptor);
      } else {
        delete (navigator as unknown as Record<string, unknown>)[name];
      }
    });
  }

  it('builds a daily result text with header, grid and url', () => {
    const text = service.buildResultText({
      result: { ...result, mode: 'DAILY' },
      grid: ['🟩🟩🟩🟩'],
      dailyChallengeNumber: 42,
      url: 'https://letter-rip.example'
    });

    expect(text).toBe([
      `Letter Rip #42 · 4 ${i18n.t('share.letters')} · 2/4`,
      '',
      '🟩🟩🟩🟩',
      '',
      'https://letter-rip.example'
    ].join('\n'));
  });

  it('includes the free play label for free games and omits empty grid/url', () => {
    const text = service.buildResultText({
      result: { ...result, mode: 'FREE' },
      grid: [],
      url: ''
    });

    expect(text).toContain(i18n.t('share.freePlay'));
    expect(text).not.toContain('\n\n');
  });

  it('returns shared when the Web Share API succeeds', async () => {
    const shareSpy = jasmine.createSpy('share').and.resolveTo(undefined);
    overrideNavigator('share', shareSpy);
    const text = 'Letter Rip';

    const outcome = await service.shareText(text);

    expect(outcome).toBe('shared');
    expect(shareSpy).toHaveBeenCalledOnceWith({ title: 'Letter Rip', text });
  });

  it('returns cancelled when the user aborts the share sheet', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    const shareSpy = jasmine.createSpy('share').and.rejectWith(abortError);
    overrideNavigator('share', shareSpy);
    const writeText = jasmine.createSpy('writeText').and.resolveTo(undefined);
    overrideNavigator('clipboard', { writeText });

    const outcome = await service.shareText('Letter Rip');

    expect(outcome).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('falls back to clipboard when share fails with another error', async () => {
    overrideNavigator('share', jasmine.createSpy('share').and.rejectWith(new Error('Unsupported')));
    const writeText = jasmine.createSpy('writeText').and.resolveTo(undefined);
    overrideNavigator('clipboard', { writeText });

    const outcome = await service.shareText('Letter Rip');

    expect(outcome).toBe('copied');
    expect(writeText).toHaveBeenCalledOnceWith('Letter Rip');
  });

  it('falls back to the legacy copy command when clipboard fails', async () => {
    overrideNavigator('share', undefined);
    overrideNavigator('clipboard', {
      writeText: jasmine.createSpy('writeText').and.rejectWith(new Error('denied'))
    });
    const execCommand = spyOn(document, 'execCommand').and.returnValue(true);

    const outcome = await service.shareText('Letter Rip');

    expect(outcome).toBe('copied');
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('returns failed when legacy copy returns false', async () => {
    overrideNavigator('share', undefined);
    overrideNavigator('clipboard', undefined);
    spyOn(document, 'execCommand').and.returnValue(false);

    const outcome = await service.shareText('Letter Rip');

    expect(outcome).toBe('failed');
  });

  it('shareResult shares the generated result text', async () => {
    const shareTextSpy = spyOn(service, 'shareText').and.resolveTo('shared');

    const outcome = await service.shareResult({
      result: { ...result, mode: 'DAILY' },
      grid: ['🟩🟩🟩🟩'],
      dailyChallengeNumber: 42,
      url: 'https://letter-rip.example'
    });

    expect(outcome).toBe('shared');
    expect(shareTextSpy).toHaveBeenCalledTimes(1);
    expect(shareTextSpy.calls.mostRecent().args[0]).toContain('Letter Rip #42');
  });
});
