import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DailyHubComponent } from './daily-hub.component';
import { TEST_ICON_PROVIDERS } from '../../testing/test-providers';
import { DailyOverviewDTO } from '../../types/dto/dailyDTO.type';

describe('DailyHubComponent', () => {
  let component: DailyHubComponent;
  let fixture: ComponentFixture<DailyHubComponent>;

  const overview: DailyOverviewDTO = {
    date: '2026-12-23',
    challengeNumber: 42,
    dailies: [
      { length: 5, state: 'AVAILABLE', sessionId: null, result: null },
      { length: 7, state: 'IN_PROGRESS', sessionId: 'session-7', result: null },
      {
        length: 11,
        state: 'FINISHED',
        sessionId: null,
        result: {
          id: 'game-1',
          word: 'palavra',
          points: 120,
          status: 'WIN',
          tries: 3,
          guesses: ['palavra'],
          playedIn: '2026-12-23T10:00:00'
        }
      }
    ],
    bonuses: {
      firstWinClaimed: false,
      firstWinPoints: 20,
      allDailiesClaimed: false,
      allDailiesPoints: 100,
      completedDailies: 1,
      totalDailies: 4
    }
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DailyHubComponent],
      providers: [TEST_ICON_PROVIDERS]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DailyHubComponent);
    component = fixture.componentInstance;
    component.i18n.setLanguage('en');
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows the loading state', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(component.i18n.t('daily.loading'));
    expect(fixture.nativeElement.querySelector('.spinner')).not.toBeNull();
  });

  it('shows the error state and emits retryRequested on retry', () => {
    const retrySpy = spyOn(component.retryRequested, 'emit');
    fixture.componentRef.setInput('error', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(component.i18n.t('daily.errorTitle'));
    const button = fixture.nativeElement.querySelector('.btn-retry') as HTMLButtonElement;
    button.click();

    expect(retrySpy).toHaveBeenCalledTimes(1);
  });

  it('renders available, in-progress and finished daily cards and emits play requests', () => {
    const dailySpy = spyOn(component.dailyRequested, 'emit');
    fixture.componentRef.setInput('overview', overview);
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('.daily-card')) as HTMLElement[];
    expect(cards.length).toBe(3);
    expect(cards[0].textContent).toContain(component.i18n.t('daily.cardAvailableBody'));
    expect(cards[0].textContent).toContain('One try per letter. Same word for every player.');
    expect(cards[1].textContent).toContain(component.i18n.t('daily.cardInProgressBody'));
    expect(cards[2].textContent).toContain('+120');
    expect(cards[2].querySelector('.outcome-tag')?.textContent).toContain(component.i18n.t('daily.outcomeWin'));

    const actions = Array.from(fixture.nativeElement.querySelectorAll('.daily-action:not(.done)')) as HTMLButtonElement[];
    expect(actions.length).toBe(2);
    actions[0].click();
    actions[1].click();
    expect(dailySpy).toHaveBeenCalledWith(5);
    expect(dailySpy).toHaveBeenCalledWith(7);
    const finishedButton = cards[2].querySelector('.daily-action') as HTMLButtonElement;
    expect(finishedButton.disabled).toBeTrue();
  });

  it('emits free play and resume requests depending on freeInProgress', () => {
    const freeSpy = spyOn(component.freeRequested, 'emit');
    fixture.detectChanges();

    let button = fixture.nativeElement.querySelector('.btn-free') as HTMLButtonElement;
    expect(button.textContent).toContain(component.i18n.t('daily.freePlay'));
    button.click();
    expect(freeSpy).toHaveBeenCalledWith(false);

    fixture.componentRef.setInput('freeInProgress', true);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector('.btn-free') as HTMLButtonElement;
    expect(button.textContent).toContain(component.i18n.t('daily.freeResume'));
    button.click();
    expect(freeSpy).toHaveBeenCalledWith(true);
  });

  it('computes bonus progress and handles empty bonuses', () => {
    expect(component.allDailiesPercent).toBe(0);

    fixture.componentRef.setInput('overview', overview);
    expect(component.allDailiesPercent).toBe(25);
  });
});
