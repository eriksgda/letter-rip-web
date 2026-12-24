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
import { GuessDistributionDTO, MatchDetailDTO, MatchHistoryDTO, MatchHistoryStatsDTO } from '../../types/dto/match-historyDTO.type';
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
  public readonly historyPageSize: number = 10;
  private historyRequestId: number = 0;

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
  public readonly leaderboardPanelId = 'leaderboard-panel';
  private readonly fallbackLeaderboardLengths: number[] = [5, 7, 11, 13];
  private leaderboardRequestId: number = 0;

  public isLearnModalOpen: boolean = false;

  public selectedMatch?: MatchDetailDTO;
  public isMatchDetailOpen: boolean = false;
  public isMatchDetailLoading: boolean = false;
  public matchDetailError: boolean = false;
  private matchDetailRequestId: number = 0;
  private lastDetailEntry?: GameResponseDTO;

  get isGuest(): boolean {
    return !this.authService.isAuthenticated();
  }

  ngOnInit(): void {
    if (this.isGuest) {
      this.contentFlag = ContentFlag.GAME;
      this.newGameButtonFLag = true;
      this.gameLaunch = { kind: 'GUEST_RESUME' };
      return;
    }

    this.loadPlayerStatus();
    this.loadDailyOverview();
  }

  startGame() {
    this.gameLaunch = { kind: this.isGuest ? 'GUEST_NEW' : 'FREE_NEW' };
    this.openGame();
  }

  playDaily(length: number) {
    if (this.isGuest) {
      this.startGame();
      return;
    }
    this.gameLaunch = { kind: 'DAILY', length };
    this.openGame();
  }

  onFreeRequested(resume: boolean) {
    if (this.isGuest) {
      this.gameLaunch = { kind: 'GUEST_RESUME' };
    } else {
      this.gameLaunch = resume ? { kind: 'FREE_RESUME' } : { kind: 'FREE_NEW' };
    }
    this.openGame();
  }

  private openGame() {
    this.newGameButtonFLag = true;
    this.contentFlag = ContentFlag.GAME;
    this.gameSession++;
    if (!this.isGuest) {
      this.loadPlayerStatus();
    }
  }

  onGameFinished() {
    this.newGameButtonFLag = false;
    if (!this.isGuest) {
      this.loadPlayerStatus();
    }
  }

  openToday() {
    if (this.isGuest) return;
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.DAILY;
    this.loadPlayerStatus();
    this.loadDailyOverview();
  }

  loadDailyOverview(): void {
    if (this.isGuest) return;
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
    if (this.isGuest) return;
    this.userService.getUserStatus().subscribe({
      next: (status) => {
        this.playerStatus = status;
      },
      error: () => {}
    });
  }

  getMatchHistory(page: number = 0) {
    if (this.isGuest) return;
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.HISTORY;
    const requestId = ++this.historyRequestId;
    this.isHistoryLoading = true;
    this.historyError = false;
    this.loadPlayerStatus();

    this.userService.getUserMatchHistory(page, this.historyPageSize).subscribe({
      next: (data) => {
        if (requestId !== this.historyRequestId) return;
        this.history = data;
        this.historyDistribution = this.buildDistribution(data.stats?.distribution ?? []);
        this.isHistoryLoading = false;
      },
      error: () => {
        if (requestId !== this.historyRequestId) return;
        this.isHistoryLoading = false;
        this.historyError = true;
        this.toastrService.error(this.i18n.t('game.historyFetchError'));
      }
    });
  }

  openLeaderboard() {
    if (this.isGuest) return;
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.LEADERBOARD;
    this.loadLeaderboard(0);
  }

  openAchievements() {
    if (this.isGuest) return;
    this.newGameButtonFLag = false;
    this.contentFlag = ContentFlag.ACHIEVEMENTS;
  }

  openSettings() {
    if (this.isGuest) return;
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

  leaderboardTabId(period: LeaderboardPeriod): string {
    return `leaderboard-tab-${period.toLowerCase()}`;
  }

  get activeLeaderboardTabId(): string {
    return this.leaderboardTabId(this.leaderboardPeriod);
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

  private buildDistribution(distribution: GuessDistributionDTO[]): DistributionEntry[] {
    const entries = (distribution ?? []).filter((entry) => entry.count > 0);
    if (entries.length === 0) return [];

    const max = Math.max(...entries.map((entry) => entry.count));
    return [...entries]
      .sort((a, b) => a.tries - b.tries)
      .map((entry) => ({
        tries: entry.tries,
        count: entry.count,
        percent: Math.round((entry.count / max) * 100)
      }));
  }

  get historyEntries(): GameResponseDTO[] {
    return this.history?.matchHistory ?? [];
  }

  get historyStats(): MatchHistoryStatsDTO | undefined {
    return this.history?.stats;
  }

  get historyPagination() {
    return this.history?.pagination;
  }

  get historyTotalGames(): number {
    return this.historyStats?.totalGames ?? this.historyEntries.length;
  }

  get historyWins(): number {
    return this.historyStats?.wins ?? this.historyEntries.filter((entry) => entry.status === 'WIN').length;
  }

  get historyLosses(): number {
    return this.historyStats?.losses ?? this.historyEntries.filter((entry) => entry.status !== 'WIN').length;
  }

  get historyWinRate(): number {
    if (this.historyStats) return this.historyStats.winRate;
    const total = this.historyEntries.length;
    return total > 0 ? Math.round((this.historyWins * 100) / total) : 0;
  }

  get historyTotalPoints(): number {
    return this.historyStats?.totalPoints
      ?? this.historyEntries.reduce((sum, entry) => sum + (entry.points ?? 0), 0);
  }

  previousHistoryPage(): void {
    const pagination = this.history?.pagination;
    if (!pagination || !pagination.hasPrevious) return;
    this.getMatchHistory(pagination.currentPage - 1);
  }

  nextHistoryPage(): void {
    const pagination = this.history?.pagination;
    if (!pagination || !pagination.hasNext) return;
    this.getMatchHistory(pagination.currentPage + 1);
  }

  openMatchDetail(entry: GameResponseDTO): void {
    this.lastDetailEntry = entry;
    this.isMatchDetailOpen = true;
    this.loadMatchDetail(entry);
  }

  onHistoryCardKeydown(event: Event, entry: GameResponseDTO): void {
    event.preventDefault();
    this.openMatchDetail(entry);
  }

  retryMatchDetail(): void {
    if (this.lastDetailEntry) {
      this.loadMatchDetail(this.lastDetailEntry);
    }
  }

  closeMatchDetail(): void {
    this.matchDetailRequestId++;
    this.isMatchDetailOpen = false;
    this.selectedMatch = undefined;
    this.isMatchDetailLoading = false;
    this.matchDetailError = false;
  }

  private loadMatchDetail(entry: GameResponseDTO): void {
    const requestId = ++this.matchDetailRequestId;
    this.selectedMatch = undefined;
    this.isMatchDetailLoading = true;
    this.matchDetailError = false;

    this.userService.getMatchDetail(entry.id).subscribe({
      next: (detail) => {
        if (requestId !== this.matchDetailRequestId) return;
        this.selectedMatch = detail;
        this.isMatchDetailLoading = false;
      },
      error: () => {
        if (requestId !== this.matchDetailRequestId) return;
        this.isMatchDetailLoading = false;
        this.matchDetailError = true;
      }
    });
  }

  openLearnModal() {
    this.isLearnModalOpen = true;
  }

  closeLearnModal() {
    this.isLearnModalOpen = false;
  }
}
