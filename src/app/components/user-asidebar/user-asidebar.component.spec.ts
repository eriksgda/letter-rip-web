import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserAsidebarComponent } from './user-asidebar.component';
import { TEST_ICON_PROVIDERS, provideTestRouter } from '../../testing/test-providers';
import { THEME_STORAGE_KEY } from '../../services/theme.service';

describe('UserAsidebarComponent', () => {
  let component: UserAsidebarComponent;
  let fixture: ComponentFixture<UserAsidebarComponent>;

  beforeEach(async () => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [UserAsidebarComponent],
      providers: [TEST_ICON_PROVIDERS, provideTestRouter()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserAsidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute('data-theme');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the theme control for guests and cycles the preference', () => {
    component.guestMode = true;
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.btn-theme') as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.getAttribute('aria-label')).toContain(component.i18n.t('theme.system'));
    expect(button.textContent).toContain(component.i18n.t('theme.system'));

    button.click();
    fixture.detectChanges();

    expect(component.theme.preference()).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(button.getAttribute('aria-label')).toContain(component.i18n.t('theme.light'));
    expect(button.textContent).toContain(component.i18n.t('theme.light'));
  });
});
