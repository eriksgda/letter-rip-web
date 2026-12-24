import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { GAME_LOAD_TIMEOUT_MS, GuessesComponent } from './guesses.component';
import { computeBoardMetrics, scrollTopToRevealRow } from './board-metrics';
import { environment } from '../../../environments/environment';
import {
  ACTIVE_SESSION_KEY,
  GUEST_ACTIVE_SESSION_KEY,
  partialRowKey
} from '../../services/game/game-session-storage';
import {
  TEST_ICON_PROVIDERS,
  TEST_TOASTR_PROVIDER,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';

describe('computeBoardMetrics', () => {
  const phoneViewports: Array<[number, number]> = [
    [320, 568],
    [360, 740],
    [390, 844],
    [430, 932]
  ];

  it('keeps the existing desktop sizing above the phone breakpoint', () => {
    expect(computeBoardMetrics(5, 5, 1280, 800)).toEqual({
      tileSizeRem: 3.25,
      tileFontRem: 1.55,
      boardWidthRem: 19
    });
    expect(computeBoardMetrics(13, 13, 1280, 800)).toEqual({
      tileSizeRem: 27 / 13,
      tileFontRem: 0.48 * (27 / 13),
      boardWidthRem: 13 * (27 / 13) + 12 * 0.4 + 1.15
    });
  });

  it('fits 5, 7, 11 and 13-letter boards inside phone widths', () => {
    for (const [width, height] of phoneViewports) {
      for (const length of [5, 7, 11, 13]) {
        const metrics = computeBoardMetrics(length, length, width, height);
        expect(metrics.boardWidthRem * 16).toBeLessThanOrEqual(width);
        expect(metrics.tileFontRem).toBeLessThanOrEqual(metrics.tileSizeRem * 0.55);
        expect(metrics.tileSizeRem).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('uses available height on short phones for 5 and 7-letter games', () => {
    const shortFive = computeBoardMetrics(5, 5, 320, 568);
    const tallFive = computeBoardMetrics(5, 5, 390, 844);
    const shortSeven = computeBoardMetrics(7, 7, 320, 568);
    const shortThirteen = computeBoardMetrics(13, 13, 320, 568);

    expect(shortFive.tileSizeRem).toBeLessThan(tallFive.tileSizeRem);
    expect(shortSeven.tileSizeRem).toBeLessThan(shortFive.tileSizeRem);
    expect(shortThirteen.tileSizeRem).toBeLessThan(shortSeven.tileSizeRem);
  });

  it('fits long-word boards without clipping on taller phones', () => {
    for (const length of [5, 7, 11, 13]) {
      const metrics = computeBoardMetrics(length, length, 390, 844);
      const boardHeightPx = (length * metrics.tileSizeRem * 16)
        + ((length - 1) * 0.22 * 16)
        + (2 * 0.35 * 16)
        + 2;
      expect(boardHeightPx).toBeLessThanOrEqual(844 - 330);
    }
  });
});

describe('scrollTopToRevealRow', () => {
  it('keeps the scroll position when the row is already visible', () => {
    expect(scrollTopToRevealRow(20, 120, 400, 40, 60, 4)).toBeNull();
  });

  it('scrolls down just enough to reveal a row below the viewport', () => {
    expect(scrollTopToRevealRow(0, 100, 400, 120, 140, 4)).toBe(44);
  });

  it('scrolls up to reveal a row above the viewport', () => {
    expect(scrollTopToRevealRow(100, 100, 400, 90, 110, 4)).toBe(86);
  });

  it('clamps the target inside the scrollable range', () => {
    expect(scrollTopToRevealRow(0, 100, 150, 120, 200, 4)).toBe(50);
    expect(scrollTopToRevealRow(20, 100, 400, -40, -20, 4)).toBe(0);
  });

  it('ignores layouts with no measurable scroll area', () => {
    expect(scrollTopToRevealRow(0, 0, 400, 20, 40)).toBeNull();
    expect(scrollTopToRevealRow(0, 100, 0, 20, 40)).toBeNull();
  });
});

describe('GuessesComponent', () => {
  let component: GuessesComponent;
  let fixture: ComponentFixture<GuessesComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    await TestBed.configureTestingModule({
      imports: [GuessesComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        TEST_TOASTR_PROVIDER,
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock = TestBed.inject(HttpTestingController);
    const startRequest = httpMock.expectOne(`${environment.apiBaseUrl}/game/start`);
    startRequest.flush({
      sessionId: 'session-1',
      wordLength: 5,
      attemptsTotal: 6,
      guesses: [],
      mode: 'FREE'
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  function cells(rowIndex: number): HTMLElement[] {
    const rows = fixture.nativeElement.querySelectorAll('.guess-wrapper');
    const row = rows[rowIndex] as HTMLElement | undefined;
    return row ? Array.from(row.querySelectorAll('.letter-wrapper')) as HTMLElement[] : [];
  }

  function pressKey(key: string): void {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    fixture.detectChanges();
  }

  function currentLetterIndex(): number {
    return (component as unknown as { currentLetterIndex: number }).currentLetterIndex;
  }

  function submitCurrentGuess(response: Record<string, unknown>): void {
    pressKey('Enter');
    const submit = httpMock.expectOne(`${environment.apiBaseUrl}/game/sessions/session-1/guess`);
    submit.flush(response);
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('re-scrolls the active row when the viewport size or orientation changes', () => {
    const scrollSpy = spyOn(component as unknown as { scrollActiveRowIntoView: () => void }, 'scrollActiveRowIntoView');
    const viewportListener = (component as unknown as { viewportChangeListener: () => void }).viewportChangeListener;

    window.dispatchEvent(new Event('resize'));
    expect(scrollSpy).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event('orientationchange'));
    expect(scrollSpy).toHaveBeenCalledTimes(2);

    viewportListener();
    expect(scrollSpy).toHaveBeenCalledTimes(3);
  });

  it('scrolls the final row into view after finishing and closing the result modal', () => {
    const scrollSpy = spyOn(component as unknown as { scrollActiveRowIntoView: () => void }, 'scrollActiveRowIntoView');

    for (const key of 'abcde') pressKey(key);
    submitCurrentGuess({
      sessionId: 'session-1',
      guess: 'abcde',
      letters: ['CORRECT', 'CORRECT', 'CORRECT', 'CORRECT', 'CORRECT'],
      finished: true,
      result: {
        id: 'game-1',
        word: 'abcde',
        points: 10,
        status: 'WIN',
        tries: 1,
        guesses: ['abcde'],
        playedIn: '2026-12-23T10:00:00'
      }
    });

    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(component.isModalOpen).toBeTrue();

    scrollSpy.calls.reset();
    component.onModalClosed();

    expect(scrollSpy).toHaveBeenCalledTimes(1);
  });

  it('scrolls the final row into view after giving up', () => {
    const scrollSpy = spyOn(component as unknown as { scrollActiveRowIntoView: () => void }, 'scrollActiveRowIntoView');

    component.openGiveUpConfirm();
    component.confirmGiveUp();

    const giveUp = httpMock.expectOne(`${environment.apiBaseUrl}/game/sessions/session-1/give-up`);
    giveUp.flush({
      id: 'game-2',
      word: 'crane',
      points: 0,
      status: 'GIVE_UP',
      tries: 0,
      guesses: [],
      playedIn: '2026-12-23T10:00:00'
    });
    fixture.detectChanges();

    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(component.isModalOpen).toBeTrue();
  });

  it('updates the board tile size for the current viewport width', () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    component.onWindowResize();
    fixture.detectChanges();
    expect(component.tileSize).toBe('3.25rem');

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 320 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 568 });
    component.onWindowResize();
    fixture.detectChanges();

    expect(component.tileSize).not.toBe('3.25rem');
    expect(parseFloat(component.boardWidth) * 16).toBeLessThanOrEqual(320);

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight });
    component.onWindowResize();
  });

  it('moves the cursor to a tapped active-row cell and saves the partial row', () => {
    cells(0)[2].click();
    fixture.detectChanges();

    expect(cells(0)[2].classList.contains('cursor')).toBeTrue();

    pressKey('c');

    expect(component.guesses[0].letters[2].char).toBe('c');
    expect(cells(0)[3].classList.contains('cursor')).toBeTrue();
    const stored = JSON.parse(sessionStorage.getItem(partialRowKey('session-1')) ?? '{}');
    expect(stored.cursor).toBe(3);
    expect(stored.chars[2]).toBe('c');
  });

  it('replaces a filled letter after tapping its cell in the active row', () => {
    pressKey('a');
    expect(component.guesses[0].letters[0].char).toBe('a');

    cells(0)[0].click();
    fixture.detectChanges();
    pressKey('b');

    expect(component.guesses[0].letters[0].char).toBe('b');
    expect(component.guesses[0].letters[1].char).toBe('');
    expect(cells(0)[1].classList.contains('cursor')).toBeTrue();
    const stored = JSON.parse(sessionStorage.getItem(partialRowKey('session-1')) ?? '{}');
    expect(stored.chars[0]).toBe('b');
    expect(stored.cursor).toBe(1);
  });

  it('ignores taps on a submitted row', () => {
    for (const key of 'abcde') pressKey(key);
    submitCurrentGuess({
      sessionId: 'session-1',
      guess: 'abcde',
      letters: ['WRONG', 'WRONG', 'WRONG', 'WRONG', 'WRONG'],
      finished: false,
      result: null
    });

    expect(cells(1)[0].classList.contains('cursor')).toBeTrue();

    cells(0)[2].click();
    fixture.detectChanges();

    expect(currentLetterIndex()).toBe(0);
    expect(cells(0)[2].classList.contains('cursor')).toBeFalse();
    expect(cells(1)[0].classList.contains('cursor')).toBeTrue();
    expect(sessionStorage.getItem(partialRowKey('session-1'))).toBeNull();
  });

  it('ignores taps after the game finishes', () => {
    for (const key of 'abcde') pressKey(key);
    submitCurrentGuess({
      sessionId: 'session-1',
      guess: 'abcde',
      letters: ['CORRECT', 'CORRECT', 'CORRECT', 'CORRECT', 'CORRECT'],
      finished: true,
      result: {
        id: 'game-1',
        word: 'abcde',
        points: 10,
        status: 'WIN',
        tries: 1,
        guesses: ['abcde'],
        playedIn: '2026-12-23T10:00:00'
      }
    });
    component.isModalOpen = false;
    fixture.detectChanges();

    cells(0)[2].click();
    fixture.detectChanges();

    expect(currentLetterIndex()).toBe(5);
    expect(cells(0).some(cell => cell.classList.contains('cursor'))).toBeFalse();
    expect(sessionStorage.getItem(partialRowKey('session-1'))).toBeNull();
  });

  it('ignores taps while submitting or loading', () => {
    component.isSubmitting = true;
    cells(0)[2].click();
    expect(currentLetterIndex()).toBe(0);

    component.isSubmitting = false;
    component.isLoading = true;
    cells(0)[3].click();
    expect(currentLetterIndex()).toBe(0);

    component.isLoading = false;
    component.loadError = true;
    cells(0)[4].click();
    expect(currentLetterIndex()).toBe(0);
  });

  it('ignores taps while a modal is open', () => {
    component.externalModalOpen = true;
    cells(0)[2].click();
    expect(currentLetterIndex()).toBe(0);

    component.externalModalOpen = false;
    component.isModalOpen = true;
    cells(0)[3].click();
    expect(currentLetterIndex()).toBe(0);
  });

  it('should ignore keyboard input while an external modal is open', () => {
    component.externalModalOpen = true;
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    fixture.detectChanges();

    expect(component.guesses[0].letters.every(letter => letter.char === '')).toBeTrue();
    httpMock.expectNone(`${environment.apiBaseUrl}/game/sessions/session-1/guess`);
  });

  it('should keep handling keyboard input when no modal is open', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));
    fixture.detectChanges();

    expect(component.guesses[0].letters[0].char).toBe('a');
  });

  it('uses the darker keyboard correct token while leaving the correct tile colour unchanged', () => {
    for (const key of 'abcde') pressKey(key);
    submitCurrentGuess({
      sessionId: 'session-1',
      guess: 'abcde',
      letters: ['CORRECT', 'CORRECT', 'CORRECT', 'CORRECT', 'CORRECT'],
      finished: true,
      result: {
        id: 'game-1',
        word: 'abcde',
        points: 10,
        status: 'WIN',
        tries: 1,
        guesses: ['abcde'],
        playedIn: '2026-12-23T10:00:00'
      }
    });
    component.isModalOpen = false;
    fixture.detectChanges();

    const key = fixture.nativeElement.querySelector('.key.correct') as HTMLElement;
    const tile = fixture.nativeElement.querySelector('.letter-wrapper.correct') as HTMLElement;
    expect(key).not.toBeNull();
    expect(tile).not.toBeNull();
    expect(getComputedStyle(key).backgroundColor).toBe('rgb(30, 122, 70)');
    expect(getComputedStyle(key).color).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(tile).backgroundColor).toBe('rgb(47, 158, 91)');
  });

  it('continues playing and saving partial rows when sessionStorage throws', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'removeItem').and.throwError('blocked');

    expect(() => {
      cells(0)[2].click();
      pressKey('c');
    }).not.toThrow();
    expect(component.guesses[0].letters[2].char).toBe('c');

    cells(0)[0].click();
    expect(() => {
      for (const key of 'abcde') pressKey(key);
    }).not.toThrow();
    expect(component.guesses[0].letters.map(letter => letter.char).join('')).toBe('abcde');

    pressKey('Enter');
    const submit = httpMock.expectOne(`${environment.apiBaseUrl}/game/sessions/session-1/guess`);
    expect(() => submit.flush({
      sessionId: 'session-1',
      guess: 'abcde',
      letters: ['WRONG', 'WRONG', 'WRONG', 'WRONG', 'WRONG'],
      finished: false,
      result: null
    })).not.toThrow();
    fixture.detectChanges();

    expect(component.isSubmitting).toBeFalse();
    expect(component.guesses[1]).toBeTruthy();
  });
});

describe('GuessesComponent load timeout and blocked storage', () => {
  let fixture: ComponentFixture<GuessesComponent>;
  let component: GuessesComponent;
  let httpMock: HttpTestingController;
  const api = environment.apiBaseUrl;

  const sessionResponse = {
    sessionId: 'session-timeout',
    wordLength: 5,
    attemptsTotal: 6,
    guesses: [],
    mode: 'FREE'
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    await TestBed.configureTestingModule({
      imports: [GuessesComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        TEST_TOASTR_PROVIDER,
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('times out a hung initial start request into the error screen and retries fresh', fakeAsync(() => {
    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    const timedOutRequest = httpMock.expectOne(`${api}/game/start`);

    tick(GAME_LOAD_TIMEOUT_MS - 1);
    expect(component.isLoading).toBeTrue();

    tick(1);
    expect(timedOutRequest.cancelled).toBeTrue();
    fixture.detectChanges();
    expect(component.isLoading).toBeFalse();
    expect(component.loadError).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain(component.i18n.t('guesses.errorTitle'));

    const retryButton = fixture.nativeElement.querySelector('.btn-retry') as HTMLButtonElement;
    expect(retryButton).not.toBeNull();
    retryButton.click();
    fixture.detectChanges();
    expect(component.isLoading).toBeTrue();

    const retryRequest = httpMock.expectOne(`${api}/game/start`);
    retryRequest.flush(sessionResponse);
    fixture.detectChanges();
    tick();

    expect(component.loadError).toBeFalse();
    expect(component.isLoading).toBeFalse();
    expect(component.wordLength).toBe(5);
  }));

  it('times out a hung active-session check without falling back to another request', fakeAsync(() => {
    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    component.launch = { kind: 'FREE_RESUME' };
    fixture.detectChanges();

    const activeRequest = httpMock.expectOne(`${api}/game/active`);
    tick(GAME_LOAD_TIMEOUT_MS);
    expect(activeRequest.cancelled).toBeTrue();
    fixture.detectChanges();

    expect(component.loadError).toBeTrue();
    httpMock.expectNone(`${api}/game/start`);

    const retryButton = fixture.nativeElement.querySelector('.btn-retry') as HTMLButtonElement;
    retryButton.click();
    fixture.detectChanges();
    const retryRequest = httpMock.expectOne(`${api}/game/start`);
    retryRequest.flush(sessionResponse);
    fixture.detectChanges();
    tick();
    expect(component.loadError).toBeFalse();
  }));

  it('keeps a guest session on timeout and retries the same guest session', fakeAsync(() => {
    sessionStorage.setItem(GUEST_ACTIVE_SESSION_KEY, 'guest-session-1');
    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    component.guestMode = true;
    component.launch = { kind: 'GUEST_RESUME' };
    fixture.detectChanges();

    const guestRequest = httpMock.expectOne(`${api}/game/guest/sessions/guest-session-1`);
    tick(GAME_LOAD_TIMEOUT_MS);
    expect(guestRequest.cancelled).toBeTrue();
    fixture.detectChanges();

    expect(component.loadError).toBeTrue();
    expect(sessionStorage.getItem(GUEST_ACTIVE_SESSION_KEY)).toBe('guest-session-1');

    const retryButton = fixture.nativeElement.querySelector('.btn-retry') as HTMLButtonElement;
    retryButton.click();
    fixture.detectChanges();

    const retryRequest = httpMock.expectOne(`${api}/game/guest/sessions/guest-session-1`);
    httpMock.expectNone(`${api}/game/guest/start`);
    retryRequest.flush({ ...sessionResponse, sessionId: 'guest-session-1' });
    fixture.detectChanges();
    tick();

    expect(component.loadError).toBeFalse();
    expect(component.wordLength).toBe(5);
  }));

  it('keeps the stored active session on timeout and retries the same session', fakeAsync(() => {
    sessionStorage.setItem(ACTIVE_SESSION_KEY, 'session-timeout');
    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    component.launch = { kind: 'FREE_RESUME' };
    fixture.detectChanges();

    const sessionRequest = httpMock.expectOne(`${api}/game/sessions/session-timeout`);
    tick(GAME_LOAD_TIMEOUT_MS);
    expect(sessionRequest.cancelled).toBeTrue();
    fixture.detectChanges();

    expect(component.loadError).toBeTrue();
    expect(sessionStorage.getItem(ACTIVE_SESSION_KEY)).toBe('session-timeout');

    const retryButton = fixture.nativeElement.querySelector('.btn-retry') as HTMLButtonElement;
    retryButton.click();
    fixture.detectChanges();

    const retryRequest = httpMock.expectOne(`${api}/game/sessions/session-timeout`);
    httpMock.expectNone(`${api}/game/start`);
    retryRequest.flush(sessionResponse);
    fixture.detectChanges();
    tick();

    expect(component.loadError).toBeFalse();
    expect(component.wordLength).toBe(5);
  }));

  it('starts and prepares a game when sessionStorage throws', () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'removeItem').and.throwError('blocked');

    expect(() => {
      fixture = TestBed.createComponent(GuessesComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    }).not.toThrow();

    httpMock.expectOne(`${api}/game/start`).flush(sessionResponse);
    expect(() => fixture.detectChanges()).not.toThrow();
    expect(component.wordLength).toBe(5);
    expect(component.loadError).toBeFalse();
  });
});
