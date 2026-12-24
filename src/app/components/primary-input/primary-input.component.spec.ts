import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrimaryInputComponent } from './primary-input.component';
import { TEST_ICON_PROVIDERS } from '../../testing/test-providers';

describe('PrimaryInputComponent', () => {
  let component: PrimaryInputComponent;
  let fixture: ComponentFixture<PrimaryInputComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [PrimaryInputComponent],
      providers: [TEST_ICON_PROVIDERS]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrimaryInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('propagates input values and touched state through the control value accessor', () => {
    const onChange = jasmine.createSpy('onChange');
    const onTouched = jasmine.createSpy('onTouched');
    component.registerOnChange(onChange);
    component.registerOnTouched(onTouched);
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    input.value = 'player1';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));

    expect(component.value).toBe('player1');
    expect(onChange).toHaveBeenCalledWith('player1');
    expect(onTouched).toHaveBeenCalledTimes(1);
  });

  it('wires aria-invalid and aria-describedby only for invalid fields with an error id', () => {
    fixture.componentRef.setInput('invalid', true);
    fixture.componentRef.setInput('errorId', 'login-username-error');
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('login-username-error');

    fixture.componentRef.setInput('invalid', false);
    fixture.detectChanges();
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
    expect(input.hasAttribute('aria-describedby')).toBeFalse();
  });

  it('toggles password visibility and exposes an accessible toggle button', () => {
    fixture.componentRef.setInput('type', 'password');
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const button = fixture.nativeElement.querySelector('.toggle-visibility') as HTMLButtonElement;

    expect(input.type).toBe('password');
    expect(button.getAttribute('aria-label')).toBe(component.i18n.t('common.showPassword'));

    button.click();
    fixture.detectChanges();

    expect(input.type).toBe('text');
    expect(button.getAttribute('aria-label')).toBe(component.i18n.t('common.hidePassword'));
  });
});
