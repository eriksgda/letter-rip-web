import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { UserService } from '../../services/user.service';
import { I18nService } from '../../services/i18n.service';
import { AchievementCode, AchievementsResponseDTO } from '../../types/dto/achievementDTO.type';
import { achievementMeta } from '../../types/models/achievement-meta';

@Component({
  selector: 'app-achievements',
  imports: [
    LucideAngularModule,
    DatePipe
  ],
  templateUrl: './achievements.component.html',
  styleUrl: './achievements.component.scss'
})
export class AchievementsComponent implements OnInit {
  public response?: AchievementsResponseDTO;
  public isLoading: boolean = false;
  public hasError: boolean = false;

  constructor(
    private userService: UserService,
    public i18n: I18nService
  ) { }

  ngOnInit(): void {
    this.loadAchievements();
  }

  loadAchievements(): void {
    this.isLoading = true;
    this.hasError = false;

    this.userService.getAchievements().subscribe({
      next: (response) => {
        this.response = response;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.hasError = true;
      }
    });
  }

  get summaryPercent(): number {
    const response = this.response;
    if (!response || response.totalCount === 0) return 0;
    return Math.round((response.unlockedCount * 100) / response.totalCount);
  }

  progressPercent(progress: number, target: number): number {
    if (target <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((progress * 100) / target)));
  }

  iconFor(code: AchievementCode): string {
    return achievementMeta(code).icon;
  }

  titleFor(code: AchievementCode): string {
    return this.i18n.t(achievementMeta(code).titleKey);
  }

  bodyFor(code: AchievementCode): string {
    return this.i18n.t(achievementMeta(code).bodyKey);
  }

  progressLabel(progress: number, target: number, code: AchievementCode): string {
    const meta = achievementMeta(code);
    const base = `${progress} / ${target}`;
    return meta.unitKey ? `${base} ${this.i18n.t(meta.unitKey)}` : base;
  }
}
