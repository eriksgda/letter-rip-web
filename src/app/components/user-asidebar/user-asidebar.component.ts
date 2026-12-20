import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { I18nService } from '../../services/i18n.service';
import { Router } from '@angular/router';
import { PlayerStatusDTO } from '../../types/dto/player-statusDTO.type';
import { ContentFlag } from '../../types/enums/content-flag.enum';

@Component({
  selector: 'app-user-asidebar',
  imports: [LucideAngularModule],
  templateUrl: './user-asidebar.component.html',
  styleUrl: './user-asidebar.component.scss'
})
export class UserAsidebarComponent {
  @Output() newGameEvent = new EventEmitter<void>();
  @Output() newHistoryEvent = new EventEmitter<void>();
  @Output() leaderboardEvent = new EventEmitter<void>();
  @Output() achievementsEvent = new EventEmitter<void>();
  @Output() settingsEvent = new EventEmitter<void>();
  @Output() dailyEvent = new EventEmitter<void>();
  @Output() learnEvent = new EventEmitter<void>();

  @Input() isGameStarted: boolean = false;
  @Input() status?: PlayerStatusDTO;
  @Input() activeContent?: ContentFlag;
  @Input() guestMode: boolean = false;

  protected readonly ContentFlag = ContentFlag;

  constructor(
    private authService: AuthService,
    private router: Router,
    public i18n: I18nService
  ) {
  }

  get username(): string {
    return this.authService.getUsername() ?? "PLAYER";
  }

  get initial(): string {
    return this.username.charAt(0).toUpperCase();
  }

  startGame(): void {
    this.newGameEvent.emit();
  }

  openDaily(): void {
    this.dailyEvent.emit();
  }

  viewMatchHistory(): void {
    this.newHistoryEvent.emit();
  }

  openLeaderboard(): void {
    this.leaderboardEvent.emit();
  }

  openAchievements(): void {
    this.achievementsEvent.emit();
  }

  openSettings(): void {
    this.settingsEvent.emit();
  }

  openLearn(): void {
    this.learnEvent.emit();
  }

  openLogin(): void {
    this.router.navigate(['/login']);
  }

  openSignup(): void {
    this.router.navigate(['/signup']);
  }

  logout(): void {
    this.authService.clearAuthToken();
  }
}
