import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-user-asidebar',
  imports: [LucideAngularModule],
  templateUrl: './user-asidebar.component.html',
  styleUrl: './user-asidebar.component.scss'
})
export class UserAsidebarComponent implements OnInit {
  @Output() newGameEvent = new EventEmitter<void>();
  @Output() newHistoryEvent = new EventEmitter<void>();
  @Output() learnEvent = new EventEmitter<void>();

  @Input() isGameStarted: boolean = false;

  username: string = "PLAYER";

  constructor(
    private authService: AuthService,
    public i18n: I18nService
  ) {
  }

  ngOnInit(): void {
    const aux = this.authService.getUsername();

    if (!aux) return;

    this.username = aux;
  }

  get initial(): string {
    return this.username.charAt(0).toUpperCase();
  }

  startGame(): void {
    this.newGameEvent.emit();
  }

  viewMatchHistory(): void {
    this.newHistoryEvent.emit();
  }

  openLearn(): void {
    this.learnEvent.emit();
  }

  logout(): void {
    this.authService.clearAuthToken();
  }
}
