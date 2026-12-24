import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ModalType } from '../../types/enums/modal-type.enum';
import { ModalComponent } from '../modal/modal.component';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';
import { Router } from '@angular/router';
import { ThemeService } from '../../services/theme.service';

@Component({
  selector: 'app-auth-layout',
  imports: [
    ModalComponent,
    LucideAngularModule
  ],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss'
})
export class AuthLayoutComponent {
  @Input() mainTitle: string = "";
  @Input() subtitle: string = "";
  @Input() primaryBtnText: string = "";
  @Input() secondaryBtnText: string = "";
  @Input() disablePrimaryBtn: boolean = true;

  @Output("submit") onSubmit = new EventEmitter();
  @Output("navigate") onNavigate = new EventEmitter();

  constructor(public i18n: I18nService, private router: Router, public theme: ThemeService) { }

  submit() {
    this.onSubmit.emit();
  }

  navigate() {
    this.onNavigate.emit();
  }

  playAsGuest() {
    this.router.navigate(['/game']);
  }

  isModalOpen: boolean = false;
  type: ModalType = ModalType.CLOSE;

  toggleModal(type: ModalType) {
    this.type = type;
    this.isModalOpen = type !== ModalType.CLOSE;
  }

  protected readonly ModalType = ModalType;
}
