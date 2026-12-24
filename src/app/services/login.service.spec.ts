import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { LoginService } from './login.service';
import { environment } from '../../environments/environment';
import { provideTestHttp, provideTestRouter } from '../testing/test-providers';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  makeTokenWithExp
} from '../testing/auth-test-utils';

describe('LoginService', () => {
  let service: LoginService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideTestRouter(), ...provideTestHttp()]
    });
    service = TestBed.inject(LoginService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('posts credentials and stores tokens in localStorage', () => {
    const accessToken = makeTokenWithExp(3600, { username: 'player1' });
    const refreshToken = makeTokenWithExp(7200, { username: 'player1', tokenType: 'refresh' });
    const nextSpy = jasmine.createSpy('next');

    service.login('player1', 'secret1').subscribe({ next: nextSpy });

    const request = httpMock.expectOne(`${environment.apiBaseUrl}/user/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'player1', password: 'secret1' });
    request.flush({ access_token: accessToken, refresh_token: refreshToken });

    expect(nextSpy).toHaveBeenCalledWith({ access_token: accessToken, refresh_token: refreshToken });
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe(accessToken);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe(refreshToken);
    expect(sessionStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });
});
