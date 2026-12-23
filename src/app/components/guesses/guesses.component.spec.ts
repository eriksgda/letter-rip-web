import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { GuessesComponent } from './guesses.component';
import { environment } from '../../../environments/environment';
import {
  TEST_ICON_PROVIDERS,
  TEST_TOASTR_PROVIDER,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';

describe('GuessesComponent', () => {
  let component: GuessesComponent;
  let fixture: ComponentFixture<GuessesComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GuessesComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        TEST_TOASTR_PROVIDER,
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GuessesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock = TestBed.inject(HttpTestingController);
    const startRequest = httpMock.expectOne(`${environment.apiBaseUrl}/game/start`);
    startRequest.flush({
      sessionId: 'session-1',
      wordLength: 5,
      attemptsTotal: 6,
      guesses: [],
      mode: 'FREE'
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ignore keyboard input while an external modal is open', () => {
    component.externalModalOpen = true;
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    fixture.detectChanges();

    expect(component.guesses[0].letters.every(letter => letter.char === '')).toBeTrue();
    httpMock.expectNone(`${environment.apiBaseUrl}/game/sessions/session-1/guess`);
  });

  it('should keep handling keyboard input when no modal is open', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));
    fixture.detectChanges();

    expect(component.guesses[0].letters[0].char).toBe('a');
  });
});
