import { Component, EventEmitter, Output } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ToastrService } from 'ngx-toastr';
import { PrimaryInputComponent } from '../primary-input/primary-input.component';
import { AccountForm } from '../../types/models/account-form.model';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { I18nService } from '../../services/i18n.service';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const passwordConfirm = group.get('passwordConfirm')?.value;
  return password === passwordConfirm ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-account-settings',
  imports: [
    ReactiveFormsModule,
    PrimaryInputComponent,
    LucideAngularModule
  ],
  templateUrl: './account-settings.component.html',
  styleUrl: './account-settings.component.scss'
})
export class AccountSettingsComponent {
  @Output() updated = new EventEmitter<void>();

  accountForm: FormGroup<AccountForm>;
  isSaving: boolean = false;
  isDeleting: boolean = false;
  confirmDelete: boolean = false;

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private toastrService: ToastrService,
    public i18n: I18nService
  ) {
    this.accountForm = new FormGroup({
      username: new FormControl(this.authService.getUsername() ?? '', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(12)
      ]),
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(80)
      ]),
      passwordConfirm: new FormControl('', [Validators.required, Validators.minLength(6)])
    }, { validators: passwordsMatchValidator });
  }

  submit(): void {
    if (this.accountForm.invalid || this.isSaving) return;

    const username = this.accountForm.value.username as string;
    const password = this.accountForm.value.password as string;

    this.isSaving = true;
    this.userService.updateAccount(username, password).subscribe({
      next: (response) => {
        this.isSaving = false;
        this.authService.setAuthTokens(response.token, response.refreshToken);
        this.toastrService.success(response.message || this.i18n.t('settings.updateSuccess'));
        this.accountForm.patchValue({
          username,
          password: '',
          passwordConfirm: ''
        });
        this.accountForm.markAsPristine();
        this.accountForm.markAsUntouched();
        this.updated.emit();
      },
      error: (error) => {
        this.isSaving = false;
        const message = typeof error.error === 'string' && error.error.length > 0
          ? error.error
          : this.i18n.t('settings.updateError');
        this.toastrService.error(message);
      }
    });
  }

  onEnterKey(event: Event): void {
    if ((event.target as HTMLElement | null)?.tagName !== 'INPUT') return;
    event.preventDefault();
    this.submit();
  }

  requestDelete(): void {
    this.confirmDelete = true;
  }

  cancelDelete(): void {
    if (this.isDeleting) return;
    this.confirmDelete = false;
  }

  deleteAccount(): void {
    if (this.isDeleting) return;

    this.isDeleting = true;
    this.userService.deleteAccount().subscribe({
      next: (response) => {
        this.isDeleting = false;
        this.toastrService.success(response.message || this.i18n.t('settings.deleteSuccess'));
        this.authService.clearAuthToken();
      },
      error: (error) => {
        this.isDeleting = false;
        const message = typeof error.error === 'string' && error.error.length > 0
          ? error.error
          : this.i18n.t('settings.deleteError');
        this.toastrService.error(message);
      }
    });
  }
}
