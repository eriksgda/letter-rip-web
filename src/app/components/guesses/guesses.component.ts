import { Component, EventEmitter, HostListener, Output } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { GameService } from '../../services/game/game.service';
import { KeyActionService } from '../../services/game/key-action.service';
import { KeyAction } from '../../types/enums/key-action.enum';
import { LetterState } from '../../types/enums/letter-state.enum';
import { GameResultDTO, GameStatus } from '../../types/dto/game-resultDTO.type';
import { ModalType } from '../../types/enums/modal-type.enum';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { ModalComponent } from '../modal/modal.component';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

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
export class GuessesComponent {
  @Output() gameFinished = new EventEmitter<void>();
  @Output() newGameRequested = new EventEmitter<void>();
  @Output() historyRequested = new EventEmitter<void>();

  public possibleContent?: GameResponseDTO;
  private isGameFinished: boolean = false;

  readonly guesses: Guess[] = [];
  readonly keyboardRows: string[][] = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
  ];

  isLoading: boolean = false;
  loadError: boolean = false;

  private word: string = "";
  private currentLetterIndex = 0;
  private currentLineIndex = 0;

  constructor(
    private keyActionService: KeyActionService,
    private gameService: GameService,
    private toastrService: ToastrService,
    public i18n: I18nService
  ) {
    this.startNewGame();
  }

  get wordLength(): number {
    return this.word.length;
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

  get tileSize(): string {
    const size = Math.max(1.9, Math.min(3.5, 30 / Math.max(this.wordLength, 5)));
    return `${size.toFixed(2)}rem`;
  }

  isActiveRow(rowIndex: number): boolean {
    return !this.isGameFinished && rowIndex === this.currentLineIndex;
  }

  isCursor(rowIndex: number, letterIndex: number): boolean {
    return !this.isGameFinished
      && rowIndex === this.currentLineIndex
      && letterIndex === this.currentLetterIndex;
  }

  startNewGame(): void {
    this.isLoading = true;
    this.loadError = false;
    this.isGameFinished = false;

    this.gameService.startGame().subscribe({
      next: (data) => {
        this.word = data.word;
        this.resetGameState();
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.loadError = true;
      }
    });
  }

  private resetGameState() {
    this.guesses.length = 0;
    this.currentLetterIndex = 0;
    this.currentLineIndex = 0;
    this.possibleContent = undefined;
    this.isGameFinished = false;

    for (let i = 0; i < this.word.length; i++) {
      const letters: Letter[] = [];
      for (let j = 0; j < this.word.length; j++) {
        letters.push({ char: "", state: LetterState.PENDING });
      }
      this.guesses.push({ letters: letters });
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.isModalOpen) return;

    const key = event.key;
    const action = this.keyActionService.getKeyAction(key);

    if (!action) return;

    event.preventDefault();
    this.handleKeyAction(action, key);
  }

  private handleKeyAction(type: KeyAction, key: string) {
    if (this.isGameFinished || this.isLoading || this.loadError) return;

    switch (type) {
      case KeyAction.SPACE:
        if (this.currentLetterIndex < this.word.length - 1) {
          this.currentLetterIndex++;
        }
        break;
      case KeyAction.BACKSPACE:
        if (this.currentLetterIndex > 0) {
          this.currentLetterIndex--;
          this.guesses[this.currentLineIndex].letters[this.currentLetterIndex].char = "";
        }
        break;
      case KeyAction.ENTER:
        const guessToSubmit = this.guesses[this.currentLineIndex];
        const isComplete = guessToSubmit.letters.every(letter => letter.char !== "");

        if (!isComplete) {
          this.toastrService.warning(this.i18n.t('guesses.completeWord'));
          return;
        }

        this.validateGuess(guessToSubmit);

        if (guessToSubmit.letters.every(letter => letter.state === LetterState.CORRECT)) {
          this.isGameFinished = true;
          this.submitGameResults(ModalType.WIN);
          return;
        }

        this.currentLineIndex++;
        this.currentLetterIndex = 0;

        if (this.currentLineIndex >= this.guesses.length) {
          this.isGameFinished = true;
          this.submitGameResults(ModalType.DEFEAT);
          return;
        }
        break;
      case KeyAction.ARROW_LEFT:
        if (this.currentLetterIndex > 0) {
          this.currentLetterIndex--;
        }
        break;
      case KeyAction.ARROW_RIGHT:
        if (this.currentLetterIndex < this.word.length - 1) {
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
  }

  private validateGuess(guess: Guess) {
    const wordArray = this.word.split("");
    const guessArray = guess.letters.map(letter => letter.char);

    for (let i = 0; i < this.word.length; i++) {
      if (guessArray[i] === wordArray[i]) {
        guess.letters[i].state = LetterState.CORRECT;
        wordArray[i] = null!;
        guessArray[i] = null!;
      }
    }

    for (let i = 0; i < this.word.length; i++) {
      if (guessArray[i] && wordArray.includes(guessArray[i])) {
        guess.letters[i].state = LetterState.PARTIAL_CORRECT;
        const index = wordArray.indexOf(guessArray[i]);
        wordArray[index] = null!;
      } else if (guessArray[i]) {
        guess.letters[i].state = LetterState.WRONG;
      }
    }
  }

  private submitGameResults(result: ModalType, giveUp: boolean = false) {
    const now = new Date();
    const status: GameStatus = giveUp ? 'GIVE_UP' : (result === ModalType.WIN ? 'WIN' : 'DEFEAT');

    const tries = giveUp
      ? this.currentLineIndex
      : (result === ModalType.WIN ? this.currentLineIndex + 1 : this.guesses.length);

    const validGuesses: string[] = this.guesses.slice(0, tries)
      .map(guess => guess.letters.map(letter => letter.char).join(""));

    const payload: GameResultDTO = {
      word: this.word,
      status,
      tries,
      guesses: validGuesses,
      playedIn: now.toISOString()
    };

    this.gameService.postResult(payload).subscribe({
      next: (response: GameResponseDTO) => {
        this.possibleContent = response;
        this.openModal(result);
      },
      error: () => {
        if (giveUp) {
          this.isGameFinished = false;
        }
        this.toastrService.error(this.i18n.t('guesses.submitError'));
      }
    });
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
      this.gameFinished.emit();
    }
  }

  openGiveUpConfirm() {
    if (this.isGameFinished || this.isLoading || this.loadError) return;
    this.openModal(ModalType.CONFIRM_GIVE_UP);
  }

  confirmGiveUp() {
    if (this.isGameFinished) return;
    this.isModalOpen = false;
    this.isGameFinished = true;
    this.submitGameResults(ModalType.DEFEAT, true);
  }

  viewResult() {
    if (!this.possibleContent) return;
    this.openModal(this.possibleContent.status === 'WIN' ? ModalType.WIN : ModalType.DEFEAT);
  }

  onPlayAgain() {
    this.isModalOpen = false;
    this.newGameRequested.emit();
  }

  onViewHistory() {
    this.isModalOpen = false;
    this.historyRequested.emit();
  }

  protected readonly ModalType = ModalType;
  protected readonly LetterState = LetterState;
}
