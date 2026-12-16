import { CommonModule } from '@angular/common';
import { Component, HostBinding, Input, Optional, Self } from '@angular/core';
import { ControlValueAccessor, FormsModule, NgControl, ReactiveFormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';

import { NzIconModule } from 'ng-zorro-antd/icon';

@Component({
  selector: 'app-custom-input',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, NzFormModule, NzInputModule, NzInputNumberModule, NzIconModule],
  templateUrl: './custom-input.component.html',
  styleUrl: './custom-input.component.css'
})
export class CustomInputComponent implements ControlValueAccessor {
  @Input() label: string = '';
  @Input() placeholder: string = '';
  @Input() type: 'text' | 'number' | 'password' | 'email' | 'textarea' = 'text';
  @Input() required: boolean = false;
  @Input() min: number | null = null;
  @Input() max: number | null = null;
  @Input() step: number | string = 1;
  @Input() rows: number = 4;
  @Input() errorTip: string = '';
  @Input() disabled: boolean = false;
  @Input() prefixIcon: string = '';
  @Input() formatThousands: boolean = false;

  @HostBinding('class.app-custom-input') hostClass = true;

  value: any = '';
  passwordVisible = false;

  onChange = (val: any) => {};
  onTouched = () => {};

  constructor(@Optional() @Self() public ngControl: NgControl) {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }
  }

  get isInvalid(): boolean {
    if (!this.ngControl) return false;
    const control = this.ngControl.control;
    return !!control && control.invalid && (control.dirty || control.touched);
  }

  get control() {
    return this.ngControl ? this.ngControl.control : null;
  }

  writeValue(val: any): void {
    this.value = val;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  handleInputChange(val: any) {
    this.value = val;
    this.onChange(val);
  }

  formatThousandsValue(value: number | string | null): string {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  handleFormattedNumberInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cursorPosition = input.selectionStart ?? input.value.length;
    const digitsBeforeCursor = input.value.slice(0, cursorPosition).replace(/\D/g, '').length;
    const digits = input.value.replace(/\D/g, '');
    const formattedValue = this.formatThousandsValue(digits);

    this.value = digits ? Number(digits) : null;
    this.onChange(this.value);
    input.value = formattedValue;

    let nextCursorPosition = 0;
    let digitsBeforeNextCursor = 0;
    while (nextCursorPosition < formattedValue.length && digitsBeforeNextCursor < digitsBeforeCursor) {
      if (/\d/.test(formattedValue[nextCursorPosition])) {
        digitsBeforeNextCursor++;
      }
      nextCursorPosition++;
    }

    input.setSelectionRange(nextCursorPosition, nextCursorPosition);
  }

  handleBlur() {
    this.onTouched();
  }
}
