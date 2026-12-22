import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameComponent } from './game.component';
import {
  TEST_ICON_PROVIDERS,
  TEST_TOASTR_PROVIDER,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';

describe('GameComponent', () => {
  let component: GameComponent;
  let fixture: ComponentFixture<GameComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        TEST_TOASTR_PROVIDER,
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
