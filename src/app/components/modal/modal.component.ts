import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ModalType } from '../../types/enums/modal-type.enum';
import { LucideAngularModule } from 'lucide-angular';
import { GameResponseDTO } from '../../types/dto/game-responseDTO.type';
import { GameMode } from '../../types/dto/game-mode.type';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-modal',
  imports: [
    LucideAngularModule
  ],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss'
})
export class ModalComponent {
  @Input() type!: ModalType;
  @Output() closed = new EventEmitter();
  @Output() confirmed = new EventEmitter();
  @Output() playAgain = new EventEmitter();
  @Output() viewHistory = new EventEmitter();

  @Input() possibleContent?: GameResponseDTO;
  @Input() sessionMode: GameMode = 'FREE';

  constructor(public i18n: I18nService) { }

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

  protected readonly ModalType = ModalType;
}
