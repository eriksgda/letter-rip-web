import { TestBed } from '@angular/core/testing';

import { LoginService } from './login.service';
import { provideTestHttp, provideTestRouter } from '../testing/test-providers';

describe('LoginService', () => {
  let service: LoginService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTestRouter(), ...provideTestHttp()]
    });
    service = TestBed.inject(LoginService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
