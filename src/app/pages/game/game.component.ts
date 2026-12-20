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
import { LeaderboardEntryDTO, LeaderboardPeriod, LeaderboardResponseDTO } from '../../types/dto/leaderboardDTO.type';
import { LeaderboardService } from '../../services/leaderboard.service';
import { AuthService } from '../../services/auth.service';
import { AccountSettingsComponent } from '../../components/account-settings/account-settings.component';
import { DailyHubComponent } from '../../components/daily-hub/daily-hub.component';
import { AchievementsComponent } from '../../components/achievements/achievements.component';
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
    AchievementsComponent,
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
    private leaderboardService: LeaderboardService,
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

  public leaderboard?: LeaderboardResponseDTO;
  public isLeaderboardLoading: boolean = false;
  public leaderboardError: boolean = false;
  public readonly leaderboardPageSize: number = 10;
  public leaderboardPeriod: LeaderboardPeriod = 'TODAY';
  public leaderboardBoard: string = 'combined';
  public readonly leaderboardPeriods: { value: LeaderboardPeriod; labelKey: string }[] = [
    { value: 'TODAY', labelKey: 'leaderboard.periodToday' },
    { value: 'WEEK', labelKey: 'leaderboard.periodWeek' },
    { value: 'ALL_TIME', labelKey: 'leaderboard.periodAllTime' }
  ];
  private readonly fallbackLeaderboardLengths: number[] = [5, 7, 11, 13];
  private leaderboardRequestId: number = 0;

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

  openAchievements() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.ACHIEVEMENTS;
  }

  openSettings() {
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.SETTINGS;
  }

  onAccountUpdated() {
    this.loadPlayerStatus();
  }

  loadLeaderboard(page: number): void {
    const requestId = ++this.leaderboardRequestId;
    this.isLeaderboardLoading = true;
    this.leaderboardError = false;

    this.leaderboardService.getLeaderboard(
      this.leaderboardPeriod,
      this.leaderboardBoard,
      page,
      this.leaderboardPageSize
    ).subscribe({
      next: (data) => {
        if (requestId !== this.leaderboardRequestId) return;
        this.leaderboard = data;
        this.isLeaderboardLoading = false;
      },
      error: () => {
        if (requestId !== this.leaderboardRequestId) return;
        this.isLeaderboardLoading = false;
        this.leaderboardError = true;
        this.toastrService.error(this.i18n.t('game.leaderboardError'));
      }
    });
  }

  selectLeaderboardPeriod(period: LeaderboardPeriod): void {
    if (this.leaderboardPeriod === period) return;
    this.leaderboardPeriod = period;
    this.leaderboardBoard = 'combined';
    this.loadLeaderboard(0);
  }

  selectLeaderboardBoard(board: string): void {
    if (this.leaderboardBoard === board) return;
    this.leaderboardBoard = board;
    this.loadLeaderboard(0);
  }

  retryLeaderboard(): void {
    this.loadLeaderboard(this.leaderboard?.pagination.currentPage ?? 0);
  }

  get leaderboardChips(): { value: string; label: string; title: string }[] {
    const combinedTitle = this.i18n.t('leaderboard.chipCombinedTitle');
    const freeTitle = this.i18n.t('leaderboard.chipFreeTitle');
    const chips = [{ value: 'combined', label: this.i18n.t('leaderboard.chipCombined'), title: combinedTitle }];

    if (this.leaderboardPeriod !== 'ALL_TIME') {
      const lengths = this.leaderboard?.lengths?.length
        ? this.leaderboard.lengths
        : this.fallbackLeaderboardLengths;
      lengths.forEach((length) => {
        chips.push({
          value: String(length),
          label: String(length),
          title: `${length} ${this.i18n.t('daily.letters')}`
        });
      });
    }

    chips.push({ value: 'free', label: this.i18n.t('leaderboard.chipFree'), title: freeTitle });
    return chips;
  }

  get leaderboardBoardHint(): string {
    if (this.leaderboardPeriod === 'ALL_TIME') {
      return this.i18n.t(
        this.leaderboardBoard === 'free' ? 'leaderboard.hintAllTimeFree' : 'leaderboard.hintAllTimeCombined'
      );
    }
    if (this.leaderboardBoard === 'free') {
      return this.i18n.t(
        this.leaderboardPeriod === 'WEEK' ? 'leaderboard.hintWeekFree' : 'leaderboard.hintTodayFree'
      );
    }
    if (this.leaderboardPeriod === 'WEEK') {
      return this.i18n.t(
        this.leaderboardBoard === 'combined' ? 'leaderboard.hintWeekCombined' : 'leaderboard.hintWeekLength'
      );
    }
    return this.i18n.t(
      this.leaderboardBoard === 'combined' ? 'leaderboard.hintTodayCombined' : 'leaderboard.hintTodayLength'
    );
  }

  get leaderboardScoreLabel(): string {
    return this.i18n.t(
      this.leaderboard?.metric === 'NORMALIZED' ? 'leaderboard.skill' : 'leaderboard.points'
    );
  }

  get showPinnedLeaderboardEntry(): boolean {
    const current = this.leaderboard?.currentPlayer;
    if (!current) return false;
    return !(this.leaderboard?.entries ?? []).some((entry) => entry.position === current.position);
  }

  formatLeaderboardScore(entry: LeaderboardEntryDTO): string {
    if (this.leaderboard?.metric === 'NORMALIZED') {
      const percent = Math.max(0, entry.score / 100);
      return `${Number.isInteger(percent) ? percent.toFixed(0) : percent.toFixed(1)}%`;
    }
    return String(entry.score);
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
