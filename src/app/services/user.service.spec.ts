import { TestBed } from '@angular/core/testing';

import { UserService } from './user.service';
import { provideTestHttp } from '../testing/test-providers';

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...provideTestHttp()]
    });
    service = TestBed.inject(UserService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
