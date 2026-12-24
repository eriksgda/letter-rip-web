import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { SignupComponent } from './signup.component';
import { environment } from '../../../environments/environment';
import {
  TEST_ICON_PROVIDERS,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  makeTokenWithExp
} from '../../testing/auth-test-utils';

describe('SignupComponent', () => {
  let component: SignupComponent;
  let fixture: ComponentFixture<SignupComponent>;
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
      imports: [SignupComponent],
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

    fixture = TestBed.createComponent(SignupComponent);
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
    component.signupForm.setValue({
      username: 'player1',
      password: 'secret1',
      passwordConfirm: 'secret1'
    });
  }

  it('does not submit an invalid form', () => {
    component.signupForm.setValue({
      username: 'abc',
      password: '123',
      passwordConfirm: '456'
    });
    component.submit();

    expect(component.isSubmitting).toBeFalse();
    httpMock.expectNone(`${environment.apiBaseUrl}/user/auth/register`);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(toastr.success).not.toHaveBeenCalled();
  });

  it('connects mismatch and field errors to the inputs with unique ids', () => {
    component.signupForm.setValue({
      username: 'abc',
      password: '12345',
      passwordConfirm: '123456'
    });
    component.signupForm.get('username')?.markAsTouched();
    component.signupForm.get('password')?.markAsTouched();
    component.signupForm.get('passwordConfirm')?.markAsTouched();
    fixture.detectChanges();

    const username = fixture.nativeElement.querySelector('#username') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    const confirm = fixture.nativeElement.querySelector('#passwordConfirm') as HTMLInputElement;
    const confirmError = fixture.nativeElement.querySelector('#signup-password-confirm-error') as HTMLElement;

    expect(username.getAttribute('aria-describedby')).toBe('signup-username-error');
    expect(password.getAttribute('aria-describedby')).toBe('signup-password-error');
    expect(confirm.getAttribute('aria-invalid')).toBe('true');
    expect(confirm.getAttribute('aria-describedby')).toBe('signup-password-confirm-error');
    expect(confirmError.textContent).toContain(component.i18n.t('validation.passwordMismatch'));
    expect(confirmError.getAttribute('role')).toBe('alert');
  });

  it('shows required and minlength text for an invalid confirm field instead of mismatch', () => {
    component.signupForm.get('passwordConfirm')?.markAsTouched();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#signup-password-confirm-error')?.textContent)
      .toContain(component.i18n.t('validation.required'));
    expect(fixture.nativeElement.querySelector('#signup-password-confirm-error')?.textContent)
      .not.toContain(component.i18n.t('validation.passwordMismatch'));

    component.signupForm.setValue({
      username: 'player1',
      password: 'secret1',
      passwordConfirm: 'abc'
    });
    component.signupForm.get('passwordConfirm')?.markAsTouched();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#signup-password-confirm-error')?.textContent)
      .toContain(component.i18n.t('validation.password'));
    expect(fixture.nativeElement.querySelector('#signup-password-confirm-error')?.textContent)
      .not.toContain(component.i18n.t('validation.passwordMismatch'));
  });

  it('submits a valid form, persists tokens and navigates to the game', () => {
    fillValidForm();
    component.submit();
    expect(component.isSubmitting).toBeTrue();

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'player1', password: 'secret1' });
    request.flush({ access_token: accessToken, refresh_token: refreshToken });

    expect(component.isSubmitting).toBeFalse();
    expect(toastr.success).toHaveBeenCalledWith(component.i18n.t('signup.success'));
    expect(router.navigate).toHaveBeenCalledWith(['game']);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(accessToken);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(refreshToken);
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
  });

  it('shows the server error toast and stops submitting when signup fails', () => {
    fillValidForm();
    component.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/register`)
      .flush('Username already taken', { status: 409, statusText: 'Conflict' });

    expect(component.isSubmitting).toBeFalse();
    expect(toastr.error).toHaveBeenCalledWith('Username already taken');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('falls back to the translated signup error for non-string errors', () => {
    fillValidForm();
    component.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/register`)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(toastr.error).toHaveBeenCalledWith(component.i18n.t('signup.error'));
  });

  it('navigates to login', () => {
    component.navigate();

    expect(router.navigate).toHaveBeenCalledWith(['login']);
  });
});
