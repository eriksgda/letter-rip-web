import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SignupComponent } from './signup.component';
import {
  TEST_ICON_PROVIDERS,
  TEST_TOASTR_PROVIDER,
  provideTestHttp,
  provideTestRouter
} from '../../testing/test-providers';

describe('SignupComponent', () => {
  let component: SignupComponent;
  let fixture: ComponentFixture<SignupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SignupComponent],
      providers: [
        TEST_ICON_PROVIDERS,
        TEST_TOASTR_PROVIDER,
        provideTestRouter(),
        ...provideTestHttp()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
