import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { GAME_LOAD_TIMEOUT_MS, GuessesComponent } from './guesses.component';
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
