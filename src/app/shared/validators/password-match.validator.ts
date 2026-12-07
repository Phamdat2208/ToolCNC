import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validator for a "confirm password" control. Attach it to the confirm control itself
 * (not to the form group): app-custom-input only reflects errors of its own control.
 *
 * It does not report an empty confirm value (let Validators.required do that) and the
 * caller must re-run `confirmControl.updateValueAndValidity()` when the password changes.
 */
export function passwordMatchValidator(passwordControlName: string): ValidatorFn {
  return (confirmControl: AbstractControl): ValidationErrors | null => {
    const passwordControl = confirmControl.parent?.get(passwordControlName);
    if (!passwordControl || !confirmControl.value) {
      return null;
    }
    return confirmControl.value === passwordControl.value ? null : { mismatch: true };
  };
}
