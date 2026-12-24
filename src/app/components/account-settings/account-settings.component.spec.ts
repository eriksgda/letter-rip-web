import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { AccountSettingsComponent } from './account-settings.component';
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

describe('AccountSettingsComponent', () => {
  let component: AccountSettingsComponent;
  let fixture: ComponentFixture<AccountSettingsComponent>;
  let httpMock: HttpTestingController;
  let router: Router;
  let toastr: jasmine.SpyObj<ToastrService>;
  const initialAccess = makeTokenWithExp(3600, { username: 'player1' });
  const initialRefresh = makeTokenWithExp(7200, { username: 'player1', tokenType: 'refresh' });

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(ACCESS_TOKEN_KEY, initialAccess);
    localStorage.setItem(REFRESH_TOKEN_KEY, initialRefresh);
    toastr = jasmine.createSpyObj('ToastrService', ['success', 'error', 'warning', 'info']);

    await TestBed.configureTestingModule({
      imports: [AccountSettingsComponent],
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

    fixture = TestBed.createComponent(AccountSettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('prefills the username from the access token', () => {
    expect(component.accountForm.get('username')?.value).toBe('player1');
  });

  it('does not submit an invalid form and connects field errors with aria attributes', () => {
    component.accountForm.patchValue({
      username: 'abc',
      password: '123',
      passwordConfirm: '456'
    });
    component.submit();
    expect(component.isSaving).toBeFalse();
    httpMock.expectNone(`${environment.apiBaseUrl}/user/account/update`);

    component.accountForm.get('username')?.markAsTouched();
    component.accountForm.get('password')?.markAsTouched();
    component.accountForm.get('passwordConfirm')?.markAsTouched();
    fixture.detectChanges();

    const username = fixture.nativeElement.querySelector('#settings-username') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#settings-password') as HTMLInputElement;
    const confirm = fixture.nativeElement.querySelector('#settings-password-confirm') as HTMLInputElement;

    expect(username.getAttribute('aria-invalid')).toBe('true');
    expect(username.getAttribute('aria-describedby')).toBe('settings-username-error');
    expect(password.getAttribute('aria-describedby')).toBe('settings-password-error');
    expect(confirm.getAttribute('aria-invalid')).toBe('true');
    expect(confirm.getAttribute('aria-describedby')).toBe('settings-password-confirm-error');
    expect(fixture.nativeElement.querySelector('#settings-password-confirm-error')?.getAttribute('role')).toBe('alert');
  });

  it('shows required, minlength and mismatch text for the confirm password', () => {
    const confirmError = () => fixture.nativeElement.querySelector('#settings-password-confirm-error') as HTMLElement | null;
    component.accountForm.get('passwordConfirm')?.markAsTouched();
    fixture.detectChanges();
    expect(confirmError()?.textContent).toContain(component.i18n.t('validation.required'));
    expect(confirmError()?.textContent).not.toContain(component.i18n.t('settings.passwordMismatch'));

    component.accountForm.patchValue({ password: 'secret1', passwordConfirm: 'abc' });
    fixture.detectChanges();
    expect(confirmError()?.textContent).toContain(component.i18n.t('settings.passwordError'));
    expect(confirmError()?.textContent).not.toContain(component.i18n.t('settings.passwordMismatch'));

    component.accountForm.patchValue({ password: 'secret1', passwordConfirm: 'secret2' });
    fixture.detectChanges();
    expect(confirmError()?.textContent).toContain(component.i18n.t('settings.passwordMismatch'));
  });

  it('updates the account, saves new tokens and resets password fields', () => {
    const updatedSpy = spyOn(component.updated, 'emit');
    const newAccess = makeTokenWithExp(3600, { username: 'newuser' });
    const newRefresh = makeTokenWithExp(7200, { username: 'newuser', tokenType: 'refresh' });
    component.accountForm.setValue({
      username: 'newuser',
      password: 'secret1',
      passwordConfirm: 'secret1'
    });

    component.submit();
    expect(component.isSaving).toBeTrue();

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/user/account/update`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ newUsername: 'newuser', newPassword: 'secret1' });
    request.flush({ message: 'Updated', token: newAccess, refreshToken: newRefresh });

    expect(component.isSaving).toBeFalse();
    expect(toastr.success).toHaveBeenCalledWith('Updated');
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(newAccess);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(newRefresh);
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(component.accountForm.get('password')?.value).toBe('');
    expect(component.accountForm.get('passwordConfirm')?.value).toBe('');
    expect(updatedSpy).toHaveBeenCalledTimes(1);
  });

  it('shows the update error without emitting updated', () => {
    const updatedSpy = spyOn(component.updated, 'emit');
    component.accountForm.setValue({
      username: 'newuser',
      password: 'secret1',
      passwordConfirm: 'secret1'
    });
    component.submit();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/account/update`)
      .flush('Could not update', { status: 400, statusText: 'Bad Request' });

    expect(component.isSaving).toBeFalse();
    expect(toastr.error).toHaveBeenCalledWith('Could not update');
    expect(updatedSpy).not.toHaveBeenCalled();
  });

  it('asks for delete confirmation and supports cancelling', () => {
    component.requestDelete();
    fixture.detectChanges();
    expect(component.confirmDelete).toBeTrue();
    expect(fixture.nativeElement.querySelector('.confirm-box')).not.toBeNull();

    component.cancelDelete();
    fixture.detectChanges();
    expect(component.confirmDelete).toBeFalse();
    expect(fixture.nativeElement.querySelector('.confirm-box')).toBeNull();
  });

  it('deletes the account, clears both storages and navigates to login', () => {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, 'legacy-access');
    component.requestDelete();
    component.deleteAccount();
    expect(component.isDeleting).toBeTrue();

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/user/account/delete`);
    expect(request.request.method).toBe('DELETE');
    request.flush({ message: 'Deleted' });

    expect(component.isDeleting).toBeFalse();
    expect(toastr.success).toHaveBeenCalledWith('Deleted');
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
  });

  it('shows the delete error and keeps the session when deletion fails', () => {
    component.requestDelete();
    component.deleteAccount();

    httpMock.expectOne(`${environment.apiBaseUrl}/user/account/delete`)
      .flush('Cannot delete', { status: 500, statusText: 'Server Error' });

    expect(component.isDeleting).toBeFalse();
    expect(toastr.error).toHaveBeenCalledWith('Cannot delete');
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(initialAccess);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
