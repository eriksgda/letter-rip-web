import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { I18nService } from '../../services/i18n.service';
import { Router } from '@angular/router';
import { PlayerStatusDTO } from '../../types/dto/player-statusDTO.type';
import { ContentFlag } from '../../types/enums/content-flag.enum';
import { ThemeService } from '../../services/theme.service';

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

  menuOpen: boolean = false;

  protected readonly ContentFlag = ContentFlag;

  constructor(
    private authService: AuthService,
    private router: Router,
    public i18n: I18nService,
    public theme: ThemeService
  ) {
  }

  get username(): string {
    return this.authService.getUsername() ?? "PLAYER";
  }

  get initial(): string {
    return this.username.charAt(0).toUpperCase();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.menuOpen) {
      this.closeMenu();
    }
  }

  startGame(): void {
    this.closeMenu();
    this.newGameEvent.emit();
  }

  openDaily(): void {
    this.closeMenu();
    this.dailyEvent.emit();
  }

  viewMatchHistory(): void {
    this.closeMenu();
    this.newHistoryEvent.emit();
  }

  openLeaderboard(): void {
    this.closeMenu();
    this.leaderboardEvent.emit();
  }

  openAchievements(): void {
    this.closeMenu();
    this.achievementsEvent.emit();
  }

  openSettings(): void {
    this.closeMenu();
    this.settingsEvent.emit();
  }

  openLearn(): void {
    this.closeMenu();
    this.learnEvent.emit();
  }

  openLogin(): void {
    this.closeMenu();
    this.router.navigate(['/login']);
  }

  openSignup(): void {
    this.closeMenu();
    this.router.navigate(['/signup']);
  }

  toggleLanguage(): void {
    this.i18n.toggleLanguage();
    this.closeMenu();
  }

  logout(): void {
    this.closeMenu();
    this.authService.clearAuthToken();
  }
}
