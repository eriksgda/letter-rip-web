import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../services/i18n.service';

type InputTypes = "text" | "password";

@Component({
  selector: 'app-primary-input',
  imports: [
    ReactiveFormsModule,
    LucideAngularModule
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PrimaryInputComponent),
      multi: true
    }
  ],
  templateUrl: './primary-input.component.html',
  styleUrl: './primary-input.component.scss'
})
export class PrimaryInputComponent implements ControlValueAccessor {
  @Input() type: InputTypes = "text";
  @Input() inputName: string = "";
  @Input() placeholder: string = "";
  @Input() label: string = "";
  @Input() autoComplete: string = "";
  @Input() invalid: boolean = false;
  @Input() errorId: string = "";

  value: string = "";
  showPassword: boolean = false;

  constructor(public i18n: I18nService) { }

  onChange: any = () => {}
  onTouched: any = () => {}

  get inputType(): InputTypes {
    if (this.type === "password" && this.showPassword) {
      return "text";
    }
    return this.type;
  }

  onInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.value = value;
    this.onChange(value);
  }

  onBlur() {
    this.onTouched();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  writeValue(value: any): void {
    this.value = value ?? "";
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {}
}
