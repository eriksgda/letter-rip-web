import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { GameComponent } from './game.component';
import { environment } from '../../../environments/environment';
import { ContentFlag } from '../../types/enums/content-flag.enum';
import {
  TEST_ICON_PROVIDERS,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  makeTokenWithExp
} from '../../testing/auth-test-utils';

describe('GameComponent', () => {
  let component: GameComponent;
  let fixture: ComponentFixture<GameComponent>;
  let httpMock: HttpTestingController;
  let router: Router;
  let toastr: jasmine.SpyObj<ToastrService>;
  const base = environment.apiBaseUrl;

  const statusResponse = {
    playerName: 'player',
    totalPoints: 120,
    totalGames: 3,
    wonGames: 2,
    defeatedGames: 1,
    winRate: 67,
    currentRanking: 4,
    memberSince: '2026-12-01',
    averageTriesPerGame: 3.5,
    bestScore: 80,
    lastPlayedAt: null,
    currentStreak: 1,
    longestStreak: 2
  };

  const dailyResponse = {
    date: '2026-12-23',
    challengeNumber: 42,
    dailies: [],
    bonuses: {
      firstWinClaimed: false,
      firstWinPoints: 20,
      allDailiesClaimed: false,
      allDailiesPoints: 100,
      completedDailies: 0,
      totalDailies: 4
    }
  };

  const historyResponse = {
    username: 'player',
    pagination: {
      currentPage: 0,
      pageSize: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      hasPrevious: false,
      hasNext: false
    },
    stats: {
      totalGames: 1,
      wins: 1,
      losses: 0,
      winRate: 100,
      totalPoints: 50,
      distribution: [{ tries: 2, count: 1 }]
    },
    matchHistory: [
      {
        id: 'game-1',
        word: 'casa',
        points: 50,
        status: 'WIN',
        tries: 2,
        guesses: ['casa'],
        playedIn: '2026-12-23T10:00:00',
        mode: 'FREE'
      }
    ]
  };

  const leaderboardResponse = {
    period: 'TODAY',
    board: 'combined',
    metric: 'POINTS',
    lengths: [5, 7],
    pagination: {
      currentPage: 0,
      pageSize: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      hasPrevious: false,
      hasNext: false
    },
    entries: [
      { position: 1, playerName: 'player', score: 120, points: 120, games: 3, wins: 2, winRate: 67 }
    ],
    currentPlayer: null
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'warning', 'info']);

    await TestBed.configureTestingModule({
      imports: [GameComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        { provide: ToastrService, useValue: toastr },
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  function flushStatus(): void {
    const request = httpMock.expectOne(`${base}/user/account/status`);
    request.flush(statusResponse);
  }

  function createSignedInComponent(): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, makeTokenWithExp(3600, { username: 'player' }));
    localStorage.setItem(REFRESH_TOKEN_KEY, makeTokenWithExp(7200, { username: 'player', tokenType: 'refresh' }));
    fixture = TestBed.createComponent(GameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    flushStatus();
    httpMock.expectOne(`${base}/game/daily`).flush(dailyResponse);
    httpMock.expectOne(`${base}/game/active`).flush(null);
    fixture.detectChanges();
  }

  it('starts in guest mode with a guest resume launch and no authenticated bootstrap calls', () => {
    fixture = TestBed.createComponent(GameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.isGuest).toBeTrue();
    expect(component.contentFlag).toBe(ContentFlag.GAME);
    expect(component.gameLaunch).toEqual({ kind: 'GUEST_RESUME' });
    expect(component.newGameButtonFLag).toBeTrue();
    httpMock.expectNone(`${base}/user/account/status`);
    httpMock.expectNone(`${base}/game/daily`);
    httpMock.expectNone(`${base}/game/active`);
    httpMock.expectOne(`${base}/game/guest/start`).flush({
      sessionId: 'guest-1',
      wordLength: 5,
      attemptsTotal: 6,
      guesses: [],
      mode: 'FREE'
    });
  });

  it('loads player status and the daily overview for signed-in players', () => {
    createSignedInComponent();

    expect(component.isGuest).toBeFalse();
    expect(component.playerStatus?.playerName).toBe('player');
    expect(component.dailyOverview?.challengeNumber).toBe(42);
    expect(component.dailyLoading).toBeFalse();
    expect(component.dailyError).toBeFalse();
  });

  it('loads match history with stats and distribution', () => {
    createSignedInComponent();

    component.getMatchHistory();
    expect(component.isHistoryLoading).toBeTrue();
    flushStatus();
    const request = httpMock.expectOne(`${base}/user/account/history?page=0&size=10`);
    request.flush(historyResponse);
    fixture.detectChanges();

    expect(component.isHistoryLoading).toBeFalse();
    expect(component.historyError).toBeFalse();
    expect(component.historyEntries.length).toBe(1);
    expect(component.historyTotalGames).toBe(1);
    expect(component.historyWins).toBe(1);
    expect(component.historyWinRate).toBe(100);
    expect(component.historyDistribution).toEqual([{ tries: 2, count: 1, percent: 100 }]);
    expect(component.contentFlag).toBe(ContentFlag.HISTORY);
    expect(fixture.nativeElement.querySelectorAll('.history-card').length).toBe(1);
  });

  it('shows the history error state and retries into a fresh request', () => {
    createSignedInComponent();

    component.getMatchHistory();
    flushStatus();
    httpMock.expectOne(`${base}/user/account/history?page=0&size=10`)
      .flush({ message: 'error' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(component.isHistoryLoading).toBeFalse();
    expect(component.historyError).toBeTrue();
    expect(toastr.error).toHaveBeenCalledWith(component.i18n.t('game.historyFetchError'));
    const retryButton = fixture.nativeElement.querySelector('.state-card .btn-primary') as HTMLButtonElement;
    expect(retryButton).not.toBeNull();

    retryButton.click();
    flushStatus();
    const retryRequest = httpMock.expectOne(`${base}/user/account/history?page=0&size=10`);
    retryRequest.flush(historyResponse);
    fixture.detectChanges();

    expect(component.historyError).toBeFalse();
    expect(component.historyEntries.length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.history-card').length).toBe(1);
  });

  it('loads the leaderboard, exposes tab/tabpanel aria links and retries after an error', () => {
    createSignedInComponent();

    component.openLeaderboard();
    expect(component.isLeaderboardLoading).toBeTrue();
    fixture.detectChanges();

    const tabs = Array.from(fixture.nativeElement.querySelectorAll('.period-tab')) as HTMLButtonElement[];
    expect(tabs.length).toBe(3);
    expect(tabs[0].id).toBe('leaderboard-tab-today');
    expect(tabs[0].getAttribute('aria-controls')).toBe('leaderboard-panel');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    const panel = fixture.nativeElement.querySelector('#leaderboard-panel') as HTMLElement;
    expect(panel.getAttribute('role')).toBe('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe('leaderboard-tab-today');

    const firstRequest = httpMock.expectOne(request =>
      request.url === `${base}/leaderboard` && request.params.get('period') === 'TODAY'
    );
    firstRequest.flush({ message: 'error' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(component.isLeaderboardLoading).toBeFalse();
    expect(component.leaderboardError).toBeTrue();
    expect(toastr.error).toHaveBeenCalledWith(component.i18n.t('game.leaderboardError'));
    const retryButton = fixture.nativeElement.querySelector('.state-card .btn-primary') as HTMLButtonElement;
    retryButton.click();

    const retryRequest = httpMock.expectOne(request =>
      request.url === `${base}/leaderboard` && request.params.get('period') === 'TODAY'
    );
    retryRequest.flush(leaderboardResponse);
    fixture.detectChanges();

    expect(component.leaderboardError).toBeFalse();
    expect(component.leaderboard?.entries.length).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.leaderboard-row').length).toBe(1);
  });

  it('updates aria-selected/aria-labelledby and requests the selected leaderboard period', () => {
    createSignedInComponent();

    component.openLeaderboard();
    fixture.detectChanges();
    const todayRequest = httpMock.expectOne(request =>
      request.url === `${base}/leaderboard` && request.params.get('period') === 'TODAY'
    );
    todayRequest.flush(leaderboardResponse);
    fixture.detectChanges();

    const weekTab = fixture.nativeElement.querySelector('#leaderboard-tab-week') as HTMLButtonElement;
    weekTab.click();
    fixture.detectChanges();

    const weekRequest = httpMock.expectOne(request =>
      request.url === `${base}/leaderboard` && request.params.get('period') === 'WEEK'
    );
    weekRequest.flush({ ...leaderboardResponse, period: 'WEEK' });
    fixture.detectChanges();

    expect(component.leaderboardPeriod).toBe('WEEK');
    expect(document.querySelector('#leaderboard-tab-week')?.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('#leaderboard-panel')?.getAttribute('aria-labelledby')).toBe('leaderboard-tab-week');
  });
});
