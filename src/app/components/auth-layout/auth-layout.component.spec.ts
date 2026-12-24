import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthLayoutComponent } from './auth-layout.component';
import { TEST_ICON_PROVIDERS, TEST_TOASTR_PROVIDER, provideTestRouter } from '../../testing/test-providers';
import { THEME_STORAGE_KEY } from '../../services/theme.service';

describe('AuthLayoutComponent', () => {
  let component: AuthLayoutComponent;
  let fixture: ComponentFixture<AuthLayoutComponent>;

  beforeEach(async () => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [AuthLayoutComponent],
      providers: [TEST_ICON_PROVIDERS, TEST_TOASTR_PROVIDER, provideTestRouter()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AuthLayoutComponent);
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

  it('cycles the theme from the auth page control', () => {
    const button = fixture.nativeElement.querySelector('.theme-btn') as HTMLButtonElement;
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
