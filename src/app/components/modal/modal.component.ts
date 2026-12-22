import {
  AfterViewChecked,
  Component,
  ElementRef,
  EventEmitter,
  HostBinding,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ModalType } from '../../types/enums/modal-type.enum';
import { LucideAngularModule } from 'lucide-angular';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { GameMode } from '../../types/dto/game-mode.type';
import { I18nService } from '../../services/i18n.service';
import { ShareService } from '../../services/share.service';
import { AchievementCode } from '../../types/dto/achievementDTO.type';
import { achievementMeta } from '../../types/models/achievement-meta';
import { MatchDetailDTO } from '../../types/dto/match-historyDTO.type';

let nextModalId = 0;

@Component({
  selector: 'app-modal',
  imports: [
    LucideAngularModule,
    DatePipe
  ],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss'
})
export class ModalComponent implements OnChanges, AfterViewChecked {
  @Input() type!: ModalType;
  @Input() open: boolean = false;
  @Output() closed = new EventEmitter();
  @Output() confirmed = new EventEmitter();
  @Output() playAgain = new EventEmitter();
  @Output() viewHistory = new EventEmitter();
  @Output() retryMatchDetail = new EventEmitter();

  @Input() possibleContent?: GameResponseDTO;
  @Input() sessionMode: GameMode = 'FREE';
  @Input() shareGrid: string[] = [];
  @Input() dailyChallengeNumber?: number | null;
  @Input() guestMode: boolean = false;
  @Input() matchDetail?: MatchDetailDTO;
  @Input() matchDetailLoading: boolean = false;
  @Input() matchDetailError: boolean = false;

  public isSharing: boolean = false;

  @ViewChild('closeButton') private closeButton?: ElementRef<HTMLButtonElement>;

  private previouslyFocusedElement: HTMLElement | null = null;
  private focusPending = false;

  readonly titleId = `modal-title-${++nextModalId}`;

  @HostBinding('class.open') get isOpen(): boolean {
    return this.open;
  }

  @HostBinding('attr.role') readonly role = 'dialog';
  @HostBinding('attr.aria-modal') readonly ariaModal = 'true';
  @HostBinding('attr.aria-labelledby') readonly ariaLabelledBy = this.titleId;

  @HostBinding('attr.inert') get inert(): string | null {
    return this.open ? null : '';
  }

  constructor(
    public i18n: I18nService,
    private shareService: ShareService,
    private toastrService: ToastrService,
    private router: Router
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    const openChange = changes['open'];
    if (!openChange) return;

    if (this.open && !openChange.previousValue) {
      this.rememberAndFocus();
    } else if (!this.open && openChange.previousValue) {
      this.restoreFocus();
    }
  }

  ngAfterViewChecked(): void {
    if (this.open && this.focusPending) {
      this.focusCloseButton();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.closed.emit();
    }
  }

  private rememberAndFocus(): void {
    const activeElement = typeof document !== 'undefined' ? document.activeElement : null;
    this.previouslyFocusedElement = activeElement instanceof HTMLElement ? activeElement : null;
    this.focusPending = true;
  }

  private focusCloseButton(): void {
    const button = this.closeButton?.nativeElement;
    if (!this.open || !button) return;

    button.focus();
    this.focusPending = false;
  }

  private restoreFocus(): void {
    this.focusPending = false;
    const previous = this.previouslyFocusedElement;
    this.previouslyFocusedElement = null;
    previous?.focus();
  }

  async onShare(): Promise<void> {
    if (!this.possibleContent || this.isSharing) return;

    this.isSharing = true;
    try {
      const outcome = await this.shareService.shareResult({
        result: this.possibleContent,
        grid: this.shareGrid,
        dailyChallengeNumber: this.dailyChallengeNumber
      });

      if (outcome === 'shared') {
        this.toastrService.success(this.i18n.t('share.shared'));
      } else if (outcome === 'copied') {
        this.toastrService.success(this.i18n.t('share.copied'));
      } else if (outcome === 'failed') {
        this.toastrService.error(this.i18n.t('share.error'));
      }
    } finally {
      this.isSharing = false;
    }
  }

  achievementIcon(code: AchievementCode): string {
    return achievementMeta(code).icon;
  }

  achievementTitle(code: AchievementCode): string {
    return this.i18n.t(achievementMeta(code).titleKey);
  }

  achievementBody(code: AchievementCode): string {
    return this.i18n.t(achievementMeta(code).bodyKey);
  }

  onClose() {
    this.closed.emit();
  }

  onConfirm() {
    this.confirmed.emit();
  }

  onPlayAgain() {
    this.playAgain.emit();
  }

  onViewHistory() {
    this.viewHistory.emit();
  }

  onRetryMatchDetail() {
    this.retryMatchDetail.emit();
  }

  goToLogin() {
    this.closed.emit();
    this.router.navigate(['/login']);
  }

  protected readonly ModalType = ModalType;
}
