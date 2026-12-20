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
import { PlayerStatusDTO } from '../../types/dto/player-statusDTO.type';
import { LeaderboardPageDTO } from '../../types/dto/leaderboardDTO.type';
import { AuthService } from '../../services/auth.service';
import { AccountSettingsComponent } from '../../components/account-settings/account-settings.component';
import { DailyHubComponent } from '../../components/daily-hub/daily-hub.component';
import { DailyOverviewDTO } from '../../types/dto/dailyDTO.type';
import { GameLaunch } from '../../types/models/game-launch.type';

interface DistributionEntry {
  tries: number;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-game',
  imports: [
    UserAsidebarComponent,
    GuessesComponent,
    ModalComponent,
    AccountSettingsComponent,
    DailyHubComponent,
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
    private gameService: GameService,
    private authService: AuthService
  ) { }

  public contentFlag: ContentFlag = ContentFlag.DAILY;
  protected readonly ContentFlag = ContentFlag;
  protected readonly ModalType = ModalType;

  public newGameButtonFLag: boolean = false;
  public gameSession: number = 0;
  public gameLaunch: GameLaunch = { kind: 'FREE_NEW' };

  public playerStatus?: PlayerStatusDTO;

  public dailyOverview?: DailyOverviewDTO;
  public dailyLoading: boolean = false;
  public dailyError: boolean = false;
  public freeSessionActive: boolean = false;

  public history?: MatchHistoryDTO;
  public isHistoryLoading: boolean = false;
  public historyError: boolean = false;
  public historyDistribution: DistributionEntry[] = [];

  public leaderboard?: LeaderboardPageDTO;
  public isLeaderboardLoading: boolean = false;
  public leaderboardError: boolean = false;
  public readonly leaderboardPageSize: number = 10;

  public isLearnModalOpen: boolean = false;

  ngOnInit(): void {
    this.loadPlayerStatus();
    this.loadDailyOverview();
  }

  startGame() {
    this.gameLaunch = { kind: 'FREE_NEW' };
    this.openGame();
  }

  playDaily(length: number) {
    this.gameLaunch = { kind: 'DAILY', length };
    this.openGame();
  }

  onFreeRequested(resume: boolean) {
    this.gameLaunch = resume ? { kind: 'FREE_RESUME' } : { kind: 'FREE_NEW' };
    this.openGame();
  }

  private openGame() {
    this.newGameButtonFLag = true;
    this.contentFlag = ContentFlag.GAME;
    this.gameSession++;
    this.loadPlayerStatus();
  }

  onGameFinished() {
    this.newGameButtonFLag = false;
    this.loadPlayerStatus();
  }

  openToday() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.DAILY;
    this.loadPlayerStatus();
    this.loadDailyOverview();
  }

  loadDailyOverview(): void {
    this.dailyLoading = true;
    this.dailyError = false;

    this.gameService.getDailyOverview().subscribe({
      next: (overview) => {
        this.dailyOverview = overview;
        this.dailyLoading = false;
      },
      error: () => {
        this.dailyLoading = false;
        this.dailyError = true;
      }
    });

    this.gameService.getActiveSession().subscribe({
      next: (session) => {
        this.freeSessionActive = !!session;
      },
      error: () => {
        this.freeSessionActive = false;
      }
    });
  }

  loadPlayerStatus(): void {
    this.userService.getUserStatus().subscribe({
      next: (status) => {
        this.playerStatus = status;
      },
      error: () => {}
    });
  }

  getMatchHistory() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.HISTORY;
    this.isHistoryLoading = true;
    this.historyError = false;
    this.loadPlayerStatus();

    this.userService.getUserMatchHistory().subscribe({
      next: (data) => {
        this.history = data;
        this.historyDistribution = this.buildDistribution(data.matchHistory);
        this.isHistoryLoading = false;
      },
      error: () => {
        this.isHistoryLoading = false;
        this.historyError = true;
        this.toastrService.error(this.i18n.t('game.historyFetchError'));
      }
    });
  }

  openLeaderboard() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.LEADERBOARD;
    this.loadLeaderboard(0);
  }

  openSettings() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.SETTINGS;
  }

  onAccountUpdated() {
    this.loadPlayerStatus();
  }

  loadLeaderboard(page: number): void {
    this.isLeaderboardLoading = true;
    this.leaderboardError = false;

    this.userService.getLeaderboard(page, this.leaderboardPageSize).subscribe({
      next: (data) => {
        this.leaderboard = data;
        this.isLeaderboardLoading = false;
      },
      error: () => {
        this.isLeaderboardLoading = false;
        this.leaderboardError = true;
        this.toastrService.error(this.i18n.t('game.leaderboardError'));
      }
    });
  }

  previousLeaderboardPage(): void {
    const pagination = this.leaderboard?.pagination;
    if (!pagination || !pagination.hasPrevious) return;
    this.loadLeaderboard(pagination.currentPage - 1);
  }

  nextLeaderboardPage(): void {
    const pagination = this.leaderboard?.pagination;
    if (!pagination || !pagination.hasNext) return;
    this.loadLeaderboard(pagination.currentPage + 1);
  }

  isCurrentPlayer(playerName: string): boolean {
    return playerName === this.authService.getUsername();
  }

  formatWinRate(value: number | null | undefined): string {
    return `${Math.round(value ?? 0)}%`;
  }

  private buildDistribution(entries: GameResponseDTO[]): DistributionEntry[] {
    const wins = entries.filter((entry) => entry.status === 'WIN');
    if (wins.length === 0) return [];

    const counts = new Map<number, number>();
    wins.forEach((entry) => {
      const tries = Math.max(1, entry.tries ?? 1);
      counts.set(tries, (counts.get(tries) ?? 0) + 1);
    });

    const max = Math.max(...counts.values());
    return [...counts.entries()]
      .sort(([a], [b]) => a - b)
      .map(([tries, count]) => ({
        tries,
        count,
        percent: Math.round((count / max) * 100)
      }));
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
