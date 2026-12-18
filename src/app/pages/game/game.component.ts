import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ToastrService } from 'ngx-toastr';
import { UserAsidebarComponent } from '../../components/user-asidebar/user-asidebar.component';
import { ContentFlag } from '../../types/enums/content-flag.enum';
import { ModalType } from '../../types/enums/modal-type.enum';
import { GuessesComponent } from '../../components/guesses/guesses.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { UserService } from '../../services/user.service';
import { MatchHistoryDTO } from '../../types/dto/match-historyDTO.type';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { I18nService } from '../../services/i18n.service';
import { GameService } from '../../services/game/game.service';

@Component({
  selector: 'app-game',
  imports: [
    UserAsidebarComponent,
    GuessesComponent,
    ModalComponent,
    LucideAngularModule,
    DatePipe
  ],
  templateUrl: './game.component.html',
  styleUrl: './game.component.scss'
})
export class GameComponent implements OnInit {
  constructor(
    private userService: UserService,
    private toastrService: ToastrService,
    public i18n: I18nService,
    private gameService: GameService
  ) { }

  public contentFlag?: ContentFlag;
  protected readonly ContentFlag = ContentFlag;
  protected readonly ModalType = ModalType;

  public newGameButtonFLag: boolean = false;
  public gameSession: number = 0;
  public resumeGame: boolean = false;

  public history?: MatchHistoryDTO;
  public isHistoryLoading: boolean = false;
  public historyError: boolean = false;

  public isLearnModalOpen: boolean = false;

  ngOnInit(): void {
    this.gameService.getActiveSession().subscribe({
      next: (session) => {
        if (!session) return;

        this.resumeGame = true;
        this.newGameButtonFLag = true;
        this.contentFlag = ContentFlag.GAME;
        this.gameSession++;
      },
      error: () => {}
    });
  }

  startGame() {
    this.resumeGame = false;
    this.newGameButtonFLag = true;
    this.contentFlag = ContentFlag.GAME;
    this.gameSession++;
  }

  onGameFinished() {
    this.newGameButtonFLag = false;
  }

  getMatchHistory() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.HISTORY;
    this.isHistoryLoading = true;
    this.historyError = false;

    this.userService.getUserMatchHistory().subscribe({
      next: (data) => {
        this.history = data;
        this.isHistoryLoading = false;
      },
      error: () => {
        this.isHistoryLoading = false;
        this.historyError = true;
        this.toastrService.error(this.i18n.t('game.historyFetchError'));
      }
    });
  }

  get historyEntries(): GameResponseDTO[] {
    return this.history?.matchHistory ?? [];
  }

  get historyWins(): number {
    return this.historyEntries.filter((entry) => entry.status === 'WIN').length;
  }

  get historyLosses(): number {
    return this.historyEntries.filter((entry) => entry.status !== 'WIN').length;
  }

  get historyWinRate(): number {
    const total = this.historyEntries.length;
    return total > 0 ? Math.round((this.historyWins * 100) / total) : 0;
  }

  get historyTotalPoints(): number {
    return this.historyEntries.reduce((sum, entry) => sum + (entry.points ?? 0), 0);
  }

  openLearnModal() {
    this.isLearnModalOpen = true;
  }

  closeLearnModal() {
    this.isLearnModalOpen = false;
  }
}
