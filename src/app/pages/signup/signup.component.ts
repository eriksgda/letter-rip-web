import { Component } from '@angular/core';
import { AbstractControl, ValidationErrors, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthLayoutComponent } from '../../components/auth-layout/auth-layout.component';
import { PrimaryInputComponent } from '../../components/primary-input/primary-input.component';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { SignupService } from '../../services/signup.service';
import { SignupForm } from '../../types/models/signup-form.model';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const passwordConfirm = group.get('passwordConfirm')?.value;
  return password === passwordConfirm ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-signup',
  imports: [
    AuthLayoutComponent,
    ReactiveFormsModule,
    PrimaryInputComponent,
    LucideAngularModule
  ],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.scss'
})
export class SignupComponent {
  signupForm: FormGroup<SignupForm>;
  isSubmitting: boolean = false;

  constructor(
    private router: Router,
    private signupService: SignupService,
    private toastrService: ToastrService,
    public i18n: I18nService
  ) {
    this.signupForm = new FormGroup({
      username: new FormControl('', [Validators.required, Validators.minLength(6)]),
      password: new FormControl('', [Validators.required, Validators.minLength(6)]),
      passwordConfirm: new FormControl('', [Validators.required, Validators.minLength(6)])
    }, { validators: passwordsMatchValidator });
  }

  submit() {
    if (this.signupForm.invalid || this.isSubmitting) return;
    this.isSubmitting = true;

    this.signupService.signup(this.signupForm.value.username, this.signupForm.value.password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.toastrService.success(this.i18n.t('signup.success'));
        this.router.navigate(["game"]);
      },
      error: (error) => {
        this.isSubmitting = false;
        const message = typeof error.error === 'string' && error.error.length > 0
          ? error.error
          : this.i18n.t('signup.error');
        this.toastrService.error(message);
      }
    });
  }

  onEnterKey(event: Event) {
    if ((event.target as HTMLElement | null)?.tagName !== 'INPUT') return;
    event.preventDefault();
    this.submit();
  }

  navigate() {
    this.router.navigate(["login"]);
  }
}
