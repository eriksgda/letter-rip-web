import { TestBed } from '@angular/core/testing';

import { GameService } from './game.service';
import { provideTestHttp } from '../../testing/test-providers';

describe('GameService', () => {
  let service: GameService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...provideTestHttp()]
    });
    service = TestBed.inject(GameService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
