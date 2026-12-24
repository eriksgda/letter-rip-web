import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  ViewChild,
  ViewChildren
} from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { timeout } from 'rxjs';
import { GameService } from '../../services/game/game.service';
import { KeyActionService } from '../../services/game/key-action.service';
import { KeyAction } from '../../types/enums/key-action.enum';
import { LetterState } from '../../types/enums/letter-state.enum';
import { ModalType } from '../../types/enums/modal-type.enum';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { GameSessionDTO, GuessResultDTO } from '../../types/dto/game-sessionDTO.type';
import { GameMode } from '../../types/dto/game-mode.type';
import { GameLaunch } from '../../types/models/game-launch.type';
import { ModalComponent } from '../modal/modal.component';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import {
  ACTIVE_SESSION_KEY,
  GUEST_ACTIVE_SESSION_KEY,
  partialRowKey,
  safeSessionGet,
  safeSessionRemove,
  safeSessionSet
} from '../../services/game/game-session-storage';
import { achievementMeta } from '../../types/models/achievement-meta';
import { computeBoardMetrics, scrollTopToRevealRow } from './board-metrics';

export const GAME_LOAD_TIMEOUT_MS = 20_000;

interface Guess {
  letters: Letter[];
}

interface Letter {
  char: string;
  state: LetterState;
}

@Component({
  selector: 'app-guesses',
  imports: [
    ModalComponent,
    LucideAngularModule
  ],
  templateUrl: './guesses.component.html',
  styleUrl: './guesses.component.scss'
})
export class GuessesComponent implements OnInit, OnDestroy {
  @Output() gameFinished = new EventEmitter<void>();
  @Output() newGameRequested = new EventEmitter<void>();
  @Output() historyRequested = new EventEmitter<void>();
  @Output() todayRequested = new EventEmitter<void>();
  @Input() launch: GameLaunch = { kind: 'FREE_NEW' };
  @Input() challengeNumber?: number | null;
  @Input() guestMode: boolean = false;
  @Input() externalModalOpen: boolean = false;

  public possibleContent?: GameResponseDTO;
  public sessionMode: GameMode = 'FREE';
  private isGameFinished: boolean = false;

  readonly guesses: Guess[] = [];
  readonly keyboardRows: string[][] = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

  isLoading: boolean = false;
  loadError: boolean = false;
  shakeRowIndex: number | null = null;
  isSubmitting: boolean = false;

  private sessionId: string | null = null;
  private wordLengthValue: number = 0;
  private currentLetterIndex = 0;
  private currentLineIndex = 0;
  private shakeTimeoutId: ReturnType<typeof setTimeout> | null = null;

  @ViewChildren('guessRow') guessRows!: QueryList<ElementRef<HTMLElement>>;
  @ViewChild('boardScroll') boardScroll?: ElementRef<HTMLElement>;

  private readonly viewportChangeListener = (): void => {
    this.updateViewportSize();
    this.scrollActiveRowIntoView();
  };

  constructor(
    private keyActionService: KeyActionService,
    private gameService: GameService,
    private toastrService: ToastrService,
    public i18n: I18nService
  ) { }

  ngOnInit(): void {
    this.updateViewportSize();
    window.visualViewport?.addEventListener('resize', this.viewportChangeListener);
    this.initializeGame();
  }

  ngOnDestroy(): void {
    window.visualViewport?.removeEventListener('resize', this.viewportChangeListener);
    if (this.shakeTimeoutId) {
      clearTimeout(this.shakeTimeoutId);
      this.shakeTimeoutId = null;
    }
  }

  get wordLength(): number {
    return this.wordLengthValue;
  }

  get attemptsTotal(): number {
    return this.guesses.length;
  }

  get currentAttempt(): number {
    return Math.min(this.currentLineIndex + 1, this.guesses.length);
  }

  get hasResult(): boolean {
    return this.isGameFinished && !!this.possibleContent;
  }

  get shareGrid(): string[] {
    const result = this.possibleContent;
    if (!result) return [];

    const submittedRows = Math.min(result.guesses?.length ?? 0, this.guesses.length);
    const grid: string[] = [];

    for (let rowIndex = 0; rowIndex < submittedRows; rowIndex++) {
      const row = this.guesses[rowIndex];
      grid.push(row.letters.map((letter) => {
        if (letter.state === LetterState.CORRECT) return '🟩';
        if (letter.state === LetterState.PARTIAL_CORRECT) return '🟨';
        return '⬛';
      }).join(''));
    }

    return grid;
  }

  get canGiveUp(): boolean {
    return !this.isGameFinished && !this.isLoading && !this.loadError && !this.isSubmitting;
  }

  private viewportWidth: number = typeof window !== 'undefined' ? window.innerWidth : 1280;
  private viewportHeight: number = typeof window !== 'undefined' ? window.innerHeight : 800;

  @HostListener('window:resize')
  onWindowResize(): void {
    this.updateViewportSize();
    this.scrollActiveRowIntoView();
  }

  @HostListener('window:orientationchange')
  onOrientationChange(): void {
    this.updateViewportSize();
    this.scrollActiveRowIntoView();
  }

  private updateViewportSize(): void {
    if (typeof window === 'undefined') return;
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  }

  private get boardMetrics() {
    return computeBoardMetrics(
      this.wordLength,
      this.guesses.length || this.wordLength,
      this.viewportWidth,
      this.viewportHeight
    );
  }

  get tileSize(): string {
    return `${this.boardMetrics.tileSizeRem.toFixed(2)}rem`;
  }

  get tileFontSize(): string {
    return `${this.boardMetrics.tileFontRem.toFixed(2)}rem`;
  }

  get boardWidth(): string {
    return `${this.boardMetrics.boardWidthRem.toFixed(2)}rem`;
  }

  isActiveRow(rowIndex: number): boolean {
    return !this.isGameFinished && rowIndex === this.currentLineIndex;
  }

  isCursor(rowIndex: number, letterIndex: number): boolean {
    return !this.isGameFinished
      && rowIndex === this.currentLineIndex
      && letterIndex === this.currentLetterIndex;
  }

  onCellClick(rowIndex: number, colIndex: number): void {
    if (this.isGameFinished || this.isLoading || this.loadError || this.isSubmitting) return;
    if (this.isModalOpen || this.externalModalOpen) return;
    if (rowIndex !== this.currentLineIndex) return;

    const row = this.guesses[rowIndex];
    if (!row || colIndex < 0 || colIndex >= row.letters.length) return;

    this.currentLetterIndex = colIndex;
    this.savePartialRow();
  }

  private initializeGame(): void {
    this.isLoading = true;
    this.loadError = false;
    this.isGameFinished = false;

    if (this.launch.kind === 'DAILY') {
      this.startDailyRequest(this.launch.length);
      return;
    }

    if (this.launch.kind === 'GUEST_NEW') {
      this.startGuestNewRequest();
      return;
    }

    if (this.launch.kind === 'GUEST_RESUME') {
      this.resumeGuestGameRequest();
      return;
    }

    if (this.guestMode) {
      this.startGuestNewRequest();
      return;
    }

    if (this.launch.kind === 'FREE_NEW') {
      this.startNewGameRequest();
      return;
    }

    const storedId = safeSessionGet(ACTIVE_SESSION_KEY);
    if (storedId) {
      this.resumeStoredGameRequest(storedId);
      return;
    }

    this.loadActiveOrStart();
  }

  private resumeStoredGameRequest(storedId: string): void {
    this.gameService.getSession(storedId).pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => {
        if (session.mode === 'DAILY') {
          safeSessionRemove(ACTIVE_SESSION_KEY);
          this.loadActiveOrStart();
          return;
        }
        this.restoreSession(session);
      },
      error: (error) => {
        if (this.isTimeoutError(error)) {
          this.showLoadError();
          return;
        }
        safeSessionRemove(ACTIVE_SESSION_KEY);
        this.loadActiveOrStart();
      }
    });
  }

  private loadActiveOrStart(): void {
    this.gameService.getActiveSession().pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => {
        if (session) {
          this.restoreSession(session);
        } else {
          this.startNewGameRequest();
        }
      },
      error: (error) => {
        if (this.isTimeoutError(error)) {
          this.showLoadError();
          return;
        }
        this.startNewGameRequest();
      }
    });
  }

  private startNewGameRequest(): void {
    this.gameService.startGame().pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => this.restoreSession(session),
      error: () => this.showLoadError()
    });
  }

  private startGuestNewRequest(): void {
    this.gameService.startGuestGame().pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => this.restoreSession(session),
      error: () => this.showLoadError()
    });
  }

  private resumeGuestGameRequest(): void {
    const storedId = safeSessionGet(GUEST_ACTIVE_SESSION_KEY);
    if (!storedId) {
      this.startGuestNewRequest();
      return;
    }

    this.gameService.getGuestSession(storedId).pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => this.restoreSession(session),
      error: (error) => {
        if (this.isTimeoutError(error)) {
          this.showLoadError();
          return;
        }
        safeSessionRemove(GUEST_ACTIVE_SESSION_KEY);
        this.startGuestNewRequest();
      }
    });
  }

  private startDailyRequest(length: number): void {
    this.gameService.startDailyChallenge(length).pipe(timeout({ each: GAME_LOAD_TIMEOUT_MS })).subscribe({
      next: (session) => this.restoreSession(session),
      error: (error) => {
        if (this.isTimeoutError(error)) {
          this.showLoadError();
          return;
        }
        this.isLoading = false;
        if (error?.status === 409) {
          this.todayRequested.emit();
          return;
        }
        this.loadError = true;
      }
    });
  }

  private isTimeoutError(error: unknown): boolean {
    return typeof error === 'object'
      && error !== null
      && (error as { name?: string }).name === 'TimeoutError';
  }

  private showLoadError(): void {
    this.isLoading = false;
    this.loadError = true;
  }

  retryStart(): void {
    this.isLoading = true;
    this.loadError = false;
    if (this.launch.kind === 'DAILY') {
      this.startDailyRequest(this.launch.length);
      return;
    }
    if (this.launch.kind === 'GUEST_NEW') {
      this.startGuestNewRequest();
      return;
    }
    if (this.launch.kind === 'GUEST_RESUME') {
      this.resumeGuestGameRequest();
      return;
    }
    if (this.guestMode) {
      this.startGuestNewRequest();
      return;
    }
    if (this.launch.kind === 'FREE_RESUME') {
      const storedId = safeSessionGet(ACTIVE_SESSION_KEY);
      if (storedId) {
        this.resumeStoredGameRequest(storedId);
        return;
      }
    }
    this.startNewGameRequest();
  }

  private restoreSession(session: GameSessionDTO): void {
    this.sessionId = session.sessionId;
    this.sessionMode = session.mode ?? 'FREE';

    if (this.guestMode) {
      safeSessionSet(GUEST_ACTIVE_SESSION_KEY, session.sessionId);
    } else if (this.sessionMode !== 'DAILY') {
      safeSessionSet(ACTIVE_SESSION_KEY, session.sessionId);
    }

    this.wordLengthValue = session.wordLength;
    this.guesses.length = 0;
    this.currentLetterIndex = 0;
    this.currentLineIndex = 0;
    this.possibleContent = undefined;
    this.isGameFinished = false;
    this.isLoading = false;
    this.loadError = false;

    const totalAttempts = Math.max(session.attemptsTotal, session.wordLength);
    for (let i = 0; i < totalAttempts; i++) {
      const letters: Letter[] = [];
      for (let j = 0; j < session.wordLength; j++) {
        letters.push({ char: "", state: LetterState.PENDING });
      }
      this.guesses.push({ letters: letters });
    }

    session.guesses.forEach((submitted, rowIndex) => {
      if (rowIndex >= this.guesses.length) return;

      const row = this.guesses[rowIndex];
      for (let j = 0; j < row.letters.length; j++) {
        row.letters[j].char = submitted.guess[j]?.toLowerCase() ?? '';
        row.letters[j].state = submitted.letters[j] ?? LetterState.PENDING;
      }
    });

    this.currentLineIndex = Math.min(session.guesses.length, this.guesses.length);

    if (this.currentLineIndex >= this.guesses.length) {
      this.isGameFinished = true;
    } else {
      this.restorePartialRow(session.sessionId, this.currentLineIndex);
    }

    this.scrollActiveRowIntoView();
  }

  private restorePartialRow(sessionId: string, rowIndex: number): void {
    const key = partialRowKey(sessionId);
    const raw = safeSessionGet(key);
    if (!raw) return;

    try {
      const data = JSON.parse(raw) as { chars?: string[]; cursor?: number };
      const row = this.guesses[rowIndex];
      if (!row || !Array.isArray(data.chars)) {
        safeSessionRemove(key);
        return;
      }

      data.chars.slice(0, row.letters.length).forEach((char, index) => {
        row.letters[index].char = typeof char === 'string' ? char.toLowerCase().slice(0, 1) : '';
      });

      const cursor = typeof data.cursor === 'number' ? data.cursor : data.chars.length;
      this.currentLetterIndex = Math.max(0, Math.min(cursor, row.letters.length));
    } catch {
      safeSessionRemove(key);
    }
  }

  private savePartialRow(): void {
    if (this.isGameFinished || this.isLoading || !this.sessionId) return;

    const row = this.guesses[this.currentLineIndex];
    if (!row) return;

    safeSessionSet(partialRowKey(this.sessionId), JSON.stringify({
      chars: row.letters.map(letter => letter.char),
      cursor: this.currentLetterIndex
    }));
  }

  private clearStoredGame(): void {
    if (this.sessionId) {
      safeSessionRemove(partialRowKey(this.sessionId));
      [ACTIVE_SESSION_KEY, GUEST_ACTIVE_SESSION_KEY].forEach((key) => {
        if (safeSessionGet(key) === this.sessionId) {
          safeSessionRemove(key);
        }
      });
    }
    this.sessionId = null;
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (this.externalModalOpen || this.isModalOpen) return;

    const key = event.key;
    const action = this.keyActionService.getKeyAction(key);

    if (!action) return;

    event.preventDefault();
    this.handleKeyAction(action, key);
  }

  private handleKeyAction(type: KeyAction, key: string) {
    if (this.isGameFinished || this.isLoading || this.loadError || this.isSubmitting) return;

    switch (type) {
      case KeyAction.SPACE:
        if (this.currentLetterIndex < this.wordLengthValue - 1) {
          this.currentLetterIndex++;
        }
        break;
      case KeyAction.BACKSPACE: {
        const currentLetters = this.guesses[this.currentLineIndex]?.letters;
        if (!currentLetters) break;

        const letterAtCursor = currentLetters[this.currentLetterIndex];
        if (letterAtCursor && letterAtCursor.char !== "") {
          letterAtCursor.char = "";
        } else if (this.currentLetterIndex > 0) {
          this.currentLetterIndex--;
          currentLetters[this.currentLetterIndex].char = "";
        }
        break;
      }
      case KeyAction.DELETE: {
        const currentLetters = this.guesses[this.currentLineIndex]?.letters;
        if (!currentLetters) break;

        if (this.currentLetterIndex < currentLetters.length) {
          currentLetters[this.currentLetterIndex].char = "";
        }
        break;
      }
      case KeyAction.ENTER:
        const guessToSubmit = this.guesses[this.currentLineIndex];
        const isComplete = guessToSubmit.letters.every(letter => letter.char !== "");

        if (!isComplete) {
          this.toastrService.warning(this.i18n.t('guesses.completeWord'));
          this.triggerShake(this.currentLineIndex);
          return;
        }

        this.submitGuess(guessToSubmit);
        return;
      case KeyAction.ARROW_LEFT:
        if (this.currentLetterIndex > 0) {
          this.currentLetterIndex--;
        }
        break;
      case KeyAction.ARROW_RIGHT:
        if (this.currentLetterIndex < this.wordLengthValue - 1) {
          this.currentLetterIndex++;
        }
        break;
      case KeyAction.LETTER:
        if (this.currentLineIndex >= this.guesses.length) return;

        const currentGuess = this.guesses[this.currentLineIndex];
        if (this.currentLetterIndex >= currentGuess.letters.length) return;

        currentGuess.letters[this.currentLetterIndex].char = key.toLowerCase();
        this.currentLetterIndex++;
        break;
      default:
        break;
    }

    this.savePartialRow();
  }

  private submitGuess(guess: Guess): void {
    if (!this.sessionId || this.isSubmitting) return;

    const guessString = guess.letters.map(letter => letter.char).join('');
    this.isSubmitting = true;

    const request$ = this.guestMode
      ? this.gameService.submitGuestGuess(this.sessionId, guessString)
      : this.gameService.submitGuess(this.sessionId, guessString);

    request$.subscribe({
      next: (response: GuessResultDTO) => {
        this.isSubmitting = false;

        for (let i = 0; i < guess.letters.length; i++) {
          if (response.guess[i]) {
            guess.letters[i].char = response.guess[i];
          }
          if (response.letters[i]) {
            guess.letters[i].state = response.letters[i];
          }
        }

        if (response.finished && response.result) {
          this.isGameFinished = true;
          this.possibleContent = response.result;
          this.clearStoredGame();
          this.openModal(response.result.status === 'WIN' ? ModalType.WIN : ModalType.DEFEAT);
          this.scrollActiveRowIntoView();
          this.notifyNewAchievements(response.result);
        } else {
          this.currentLineIndex++;
          this.currentLetterIndex = 0;
          if (this.sessionId) {
            safeSessionRemove(partialRowKey(this.sessionId));
          }
          this.scrollActiveRowIntoView();
        }
      },
      error: (error) => {
        this.isSubmitting = false;

        if (error.status === 400) {
          this.toastrService.error(this.i18n.t('guesses.invalidWord'));
        } else {
          this.toastrService.error(this.i18n.t('guesses.guessError'));
        }
        this.triggerShake(this.currentLineIndex);
      }
    });
  }

  private triggerShake(rowIndex: number): void {
    if (this.shakeTimeoutId) {
      clearTimeout(this.shakeTimeoutId);
    }
    this.shakeRowIndex = rowIndex;
    this.shakeTimeoutId = setTimeout(() => {
      this.shakeRowIndex = null;
      this.shakeTimeoutId = null;
    }, 450);
  }

  private scrollActiveRowIntoView(): void {
    setTimeout(() => {
      const container = this.boardScroll?.nativeElement;
      const rows = this.guessRows?.toArray();
      if (!container || !rows || rows.length === 0) return;

      const index = this.isGameFinished
        ? rows.length - 1
        : Math.min(this.currentLineIndex, rows.length - 1);
      const rowElement = rows[index]?.nativeElement;
      if (!rowElement) return;

      const containerRect = container.getBoundingClientRect();
      const rowRect = rowElement.getBoundingClientRect();
      const rowTop = rowRect.top - containerRect.top + container.scrollTop;
      const rowBottom = rowTop + rowRect.height;
      const target = scrollTopToRevealRow(
        container.scrollTop,
        container.clientHeight,
        container.scrollHeight,
        rowTop,
        rowBottom,
        4
      );

      if (target !== null) {
        container.scrollTop = target;
      }
    });
  }

  letterAriaLabel(letter: Letter): string {
    if (!letter.char) {
      return this.i18n.t('guesses.emptyCell');
    }

    const stateLabel = letter.state === LetterState.CORRECT
      ? this.i18n.t('guesses.correctLetter')
      : letter.state === LetterState.PARTIAL_CORRECT
        ? this.i18n.t('guesses.presentLetter')
        : letter.state === LetterState.WRONG
          ? this.i18n.t('guesses.absentLetter')
          : '';

    return `${letter.char.toUpperCase()}${stateLabel ? ', ' + stateLabel : ''}`;
  }

  getKeyState(letter: string): LetterState | null {
    let state: LetterState | null = null;

    for (const guess of this.guesses) {
      for (const item of guess.letters) {
        if (item.state === LetterState.PENDING || item.char.toUpperCase() !== letter) {
          continue;
        }
        if (item.state === LetterState.CORRECT) {
          return LetterState.CORRECT;
        }
        if (item.state === LetterState.PARTIAL_CORRECT) {
          state = LetterState.PARTIAL_CORRECT;
        } else if (state === null) {
          state = LetterState.WRONG;
        }
      }
    }

    return state;
  }

  onLetterClick(letter: string): void {
    this.handleKeyAction(KeyAction.LETTER, letter.toLowerCase());
  }

  onBackspaceClick(): void {
    this.handleKeyAction(KeyAction.BACKSPACE, KeyAction.BACKSPACE);
  }

  onEnterClick(): void {
    this.handleKeyAction(KeyAction.ENTER, KeyAction.ENTER);
  }

  isModalOpen: boolean = false;
  type: ModalType = ModalType.CLOSE;

  openModal(type: ModalType) {
    this.type = type;
    this.isModalOpen = true;
  }

  onModalClosed() {
    const wasResult = this.type === ModalType.WIN || this.type === ModalType.DEFEAT;
    this.isModalOpen = false;
    if (wasResult) {
      this.scrollActiveRowIntoView();
      this.gameFinished.emit();
      if (this.possibleContent?.mode === 'DAILY') {
        this.todayRequested.emit();
      }
    }
  }

  openGiveUpConfirm() {
    if (!this.canGiveUp) return;
    this.openModal(ModalType.CONFIRM_GIVE_UP);
  }

  confirmGiveUp() {
    if (this.isGameFinished || !this.sessionId || this.isSubmitting) return;

    this.isModalOpen = false;
    this.isGameFinished = true;
    this.isSubmitting = true;

    const request$ = this.guestMode
      ? this.gameService.giveUpGuest(this.sessionId)
      : this.gameService.giveUp(this.sessionId);

    request$.subscribe({
      next: (result) => {
        this.isSubmitting = false;
        this.possibleContent = result;
        this.clearStoredGame();
        this.openModal(ModalType.DEFEAT);
        this.scrollActiveRowIntoView();
        this.notifyNewAchievements(result);
      },
      error: () => {
        this.isSubmitting = false;
        this.isGameFinished = false;
        this.toastrService.error(this.i18n.t('guesses.giveUpError'));
      }
    });
  }

  private notifyNewAchievements(result: GameResponseDTO): void {
    result.newAchievements?.forEach((achievement) => {
      const meta = achievementMeta(achievement.code);
      this.toastrService.success(
        this.i18n.t(meta.titleKey),
        this.i18n.t('achievements.toastUnlocked')
      );
    });
  }

  viewResult() {
    if (!this.possibleContent) return;
    this.openModal(this.possibleContent.status === 'WIN' ? ModalType.WIN : ModalType.DEFEAT);
  }

  onPlayAgain() {
    this.isModalOpen = false;
    const isDaily = this.possibleContent?.mode === 'DAILY';
    this.clearStoredGame();
    if (isDaily) {
      this.todayRequested.emit();
      return;
    }
    this.newGameRequested.emit();
  }

  onViewHistory() {
    if (this.guestMode) return;
    this.isModalOpen = false;
    this.clearStoredGame();
    this.historyRequested.emit();
  }

  protected readonly ModalType = ModalType;
  protected readonly LetterState = LetterState;
}
