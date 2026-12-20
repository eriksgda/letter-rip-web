import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { DailyOverviewDTO, DailyState } from '../../types/dto/dailyDTO.type';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';

@Component({
  selector: 'app-daily-hub',
  imports: [LucideAngularModule],
  templateUrl: './daily-hub.component.html',
  styleUrl: './daily-hub.component.scss'
})
export class DailyHubComponent {
  @Input() overview?: DailyOverviewDTO;
  @Input() loading: boolean = false;
  @Input() error: boolean = false;
  @Input() freeInProgress: boolean = false;

  @Output() dailyRequested = new EventEmitter<number>();
  @Output() freeRequested = new EventEmitter<boolean>();
  @Output() retryRequested = new EventEmitter<void>();

  constructor(public i18n: I18nService) { }

  stateLabel(state: DailyState): string {
    switch (state) {
      case 'IN_PROGRESS':
        return this.i18n.t('daily.stateInProgress');
      case 'FINISHED':
        return this.i18n.t('daily.stateFinished');
      default:
        return this.i18n.t('daily.stateAvailable');
    }
  }

  outcomeLabel(result: GameResponseDTO | null): string {
    if (!result) return '';
    switch (result.status) {
      case 'WIN':
        return this.i18n.t('daily.outcomeWin');
      case 'GIVE_UP':
        return this.i18n.t('daily.outcomeGiveUp');
      default:
        return this.i18n.t('daily.outcomeDefeat');
    }
  }

  get allDailiesPercent(): number {
    const bonuses = this.overview?.bonuses;
    if (!bonuses || bonuses.totalDailies === 0) return 0;
    return Math.round((bonuses.completedDailies * 100) / bonuses.totalDailies);
  }
}
