import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { LoginComponent } from './login.component';
import { environment } from '../../../environments/environment';
import {
  TEST_ICON_PROVIDERS,
  TEST_TOASTR_PROVIDER,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  makeTokenWithExp
} from '../../testing/auth-test-utils';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let httpMock: HttpTestingController;
  let router: Router;
  let toastr: jasmine.SpyObj<ToastrService>;
  const accessToken = makeTokenWithExp(3600, { username: 'player1' });
  const refreshToken = makeTokenWithExp(7200, { username: 'player1', tokenType: 'refresh' });

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'warning', 'info']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        { provide: ToastrService, useValue: toastr },
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    httpMock = TestBed.inject(HttpTestingController);

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  function fillValidForm(): void {
    component.loginForm.setValue({ username: 'player1', password: 'secret1' });
  }

  it('does not submit an invalid form', () => {
    component.loginForm.setValue({ username: 'abc', password: '' });
    component.submit();

    expect(component.isSubmitting).toBeFalse();
    httpMock.expectNone(`${environment.apiBaseUrl}/user/auth/login`);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(toastr.success).not.toHaveBeenCalled();
    expect(toastr.error).not.toHaveBeenCalled();
  });

  it('connects field errors to the inputs with aria attributes', () => {
    component.loginForm.get('username')?.markAsTouched();
    component.loginForm.get('password')?.markAsTouched();
    component.loginForm.get('username')?.setValue('abc');
    component.loginForm.get('password')?.setValue('');
    fixture.detectChanges();

    const username = fixture.nativeElement.querySelector('#username') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    const usernameError = fixture.nativeElement.querySelector('#login-username-error') as HTMLElement;
    const passwordError = fixture.nativeElement.querySelector('#login-password-error') as HTMLElement;

    expect(username.getAttribute('aria-invalid')).toBe('true');
    expect(username.getAttribute('aria-describedby')).toBe('login-username-error');
    expect(password.getAttribute('aria-invalid')).toBe('true');
    expect(password.getAttribute('aria-describedby')).toBe('login-password-error');
    expect(usernameError.textContent).toContain(component.i18n.t('validation.username'));
    expect(passwordError.textContent).toContain(component.i18n.t('validation.password'));
    expect(usernameError.getAttribute('role')).toBe('alert');
  });

  it('submits a valid form, persists tokens and navigates to the game', () => {
    fillValidForm();
    component.submit();
    expect(component.isSubmitting).toBeTrue();

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'player1', password: 'secret1' });
    request.flush({ access_token: accessToken, refresh_token: refreshToken });

    expect(component.isSubmitting).toBeFalse();
    expect(toastr.success).toHaveBeenCalledWith(component.i18n.t('login.success'));
    expect(router.navigate).toHaveBeenCalledWith(['game']);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(accessToken);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(refreshToken);
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('shows the server error toast and stops submitting when login fails', () => {
    fillValidForm();
    component.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/login`)
      .flush('Invalid credentials', { status: 400, statusText: 'Bad Request' });

    expect(component.isSubmitting).toBeFalse();
    expect(toastr.error).toHaveBeenCalledWith('Invalid credentials');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('falls back to the translated login error for non-string errors', () => {
    fillValidForm();
    component.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/login`)
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect(toastr.error).toHaveBeenCalledWith(component.i18n.t('login.error'));
  });

  it('navigates to signup', () => {
    component.navigate();

    expect(router.navigate).toHaveBeenCalledWith(['signup']);
  });
});
