import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserAsidebarComponent } from './user-asidebar.component';
import { TEST_ICON_PROVIDERS, provideTestRouter } from '../../testing/test-providers';

describe('UserAsidebarComponent', () => {
  let component: UserAsidebarComponent;
  let fixture: ComponentFixture<UserAsidebarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserAsidebarComponent],
      providers: [TEST_ICON_PROVIDERS, provideTestRouter()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserAsidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
