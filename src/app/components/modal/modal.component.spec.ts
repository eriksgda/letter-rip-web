import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalComponent } from './modal.component';
import { ModalType } from '../../types/enums/modal-type.enum';
import { TEST_ICON_PROVIDERS, TEST_TOASTR_PROVIDER, provideTestRouter } from '../../testing/test-providers';

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
      providers: [TEST_ICON_PROVIDERS, TEST_TOASTR_PROVIDER, provideTestRouter()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
    component.type = ModalType.LEARN;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should expose dialog semantics and a labelled title when open', () => {
    const host = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const labelledBy = host.getAttribute('aria-labelledby');
    expect(host.getAttribute('role')).toBe('dialog');
    expect(host.getAttribute('aria-modal')).toBe('true');
    expect(labelledBy).toBeTruthy();
    expect(host.classList.contains('open')).toBeTrue();
    expect(host.hasAttribute('inert')).toBeFalse();
    const title = host.querySelector(`[id="${labelledBy}"]`);
    expect(title).not.toBeNull();
    expect(title?.textContent?.trim()).toBe(component.i18n.t('modal.learn.title'));
  });

  it('should give each modal instance its own title id', () => {
    const secondFixture = TestBed.createComponent(ModalComponent);
    const secondComponent = secondFixture.componentInstance;
    secondComponent.type = ModalType.LEARN;
    secondFixture.detectChanges();

    fixture.componentRef.setInput('open', true);
    secondFixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    secondFixture.detectChanges();

    const firstHost = fixture.nativeElement as HTMLElement;
    const secondHost = secondFixture.nativeElement as HTMLElement;
    const firstLabelId = firstHost.getAttribute('aria-labelledby');
    const secondLabelId = secondHost.getAttribute('aria-labelledby');

    expect(firstLabelId).toBeTruthy();
    expect(secondLabelId).toBeTruthy();
    expect(firstLabelId).not.toBe(secondLabelId);

    const firstTitle = firstHost.querySelector(`[id="${firstLabelId}"]`);
    const secondTitle = secondHost.querySelector(`[id="${secondLabelId}"]`);
    expect(firstTitle).not.toBeNull();
    expect(secondTitle).not.toBeNull();
    expect(firstTitle?.textContent?.trim()).toBe(component.i18n.t('modal.learn.title'));
    expect(secondTitle?.textContent?.trim()).toBe(secondComponent.i18n.t('modal.learn.title'));
    secondFixture.destroy();
  });

  it('should be inert when closed', () => {
    const host = fixture.nativeElement as HTMLElement;

    expect(host.hasAttribute('inert')).toBeTrue();
    expect(host.classList.contains('open')).toBeFalse();
  });

  it('should emit closed on Escape only when open', () => {
    const emitSpy = spyOn(component.closed, 'emit');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(emitSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('traps Tab and Shift+Tab focus inside the open modal', () => {
    fixture.componentRef.setInput('type', ModalType.LANGUAGE);
    fixture.detectChanges();
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(host.querySelectorAll('button')) as HTMLButtonElement[];
    expect(buttons.length).toBeGreaterThan(1);
    const closeButton = buttons[0];
    const lastButton = buttons[buttons.length - 1];
    expect(document.activeElement).toBe(closeButton);

    lastButton.focus();
    const forwardTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.dispatchEvent(forwardTab);
    expect(forwardTab.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(closeButton);

    const backwardTab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, shiftKey: true });
    document.dispatchEvent(backwardTab);
    expect(backwardTab.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(lastButton);
  });

  it('marks background siblings inert while open and restores them on close', () => {
    const host = fixture.nativeElement as HTMLElement;
    const parent = host.parentElement as HTMLElement;
    const background = document.createElement('div');
    background.setAttribute('aria-hidden', 'false');
    parent.insertBefore(background, host);

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(background.hasAttribute('inert')).toBeTrue();
    expect(background.getAttribute('aria-hidden')).toBe('true');

    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();
    expect(background.hasAttribute('inert')).toBeFalse();
    expect(background.getAttribute('aria-hidden')).toBe('false');
    background.remove();
  });

  it('should move focus into the modal on open and restore it on close', () => {
    const previousButton = document.createElement('button');
    previousButton.type = 'button';
    document.body.appendChild(previousButton);
    previousButton.focus();
    expect(document.activeElement).toBe(previousButton);

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const closeButton = host.querySelector('.close-btn-wrapper button') as HTMLButtonElement;
    expect(closeButton).not.toBeNull();
    expect(document.activeElement).toBe(closeButton);

    fixture.componentRef.setInput('open', false);
    fixture.detectChanges();

    expect(document.activeElement).toBe(previousButton);
    previousButton.remove();
  });
});
