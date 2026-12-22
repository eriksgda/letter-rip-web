import { TestBed } from '@angular/core/testing';

import { SignupService } from './signup.service';
import { provideTestHttp, provideTestRouter } from '../testing/test-providers';

describe('SignupService', () => {
  let service: SignupService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTestRouter(), ...provideTestHttp()]
    });
    service = TestBed.inject(SignupService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
