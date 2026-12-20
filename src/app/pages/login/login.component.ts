import { Component } from '@angular/core';
import { AuthLayoutComponent } from '../../components/auth-layout/auth-layout.component';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PrimaryInputComponent } from '../../components/primary-input/primary-input.component';
import { Router } from '@angular/router';
import { LoginService } from '../../services/login.service';
import { ToastrService } from 'ngx-toastr';

import { LoginForm } from '../../types/models/login-form.model';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

@Component({
  selector: 'app-login',
  imports: [
    AuthLayoutComponent,
    ReactiveFormsModule,
    PrimaryInputComponent,
    LucideAngularModule
  ],
  providers: [
    LoginService
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  loginForm: FormGroup<LoginForm>;
  isSubmitting: boolean = false;

  constructor(
    private router: Router,
    private loginService: LoginService,
    private toastrService: ToastrService,
    public i18n: I18nService
  ) {
    this.loginForm = new FormGroup({
      username: new FormControl('', [Validators.required, Validators.minLength(6)]),
      password: new FormControl('', [Validators.required, Validators.minLength(6)])
    })
  }

  submit() {
    if (this.loginForm.invalid || this.isSubmitting) return;
    this.isSubmitting = true;

    this.loginService.login(this.loginForm.value.username, this.loginForm.value.password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.toastrService.success(this.i18n.t('login.success'));
        this.router.navigate(["game"]);
      },
      error: (error) => {
        this.isSubmitting = false;
        const message = typeof error.error === 'string' && error.error.length > 0
          ? error.error
          : this.i18n.t('login.error');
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
    this.router.navigate(["signup"]);
  }
}
