import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { GuessesComponent } from './guesses.component';
import { environment } from '../../../environments/environment';
import { partialRowKey } from '../../services/game/game-session-storage';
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
    sessionStorage.clear();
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
});
