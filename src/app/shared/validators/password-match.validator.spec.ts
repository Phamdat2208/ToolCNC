import { FormControl, FormGroup } from '@angular/forms';
import { passwordMatchValidator } from './password-match.validator';

describe('passwordMatchValidator', () => {
  /** Builds the group first, then sets the confirm value so the validator can see its parent. */
  function confirmControlWith(password: string, confirm: string): FormControl {
    const confirmControl = new FormControl('', passwordMatchValidator('password'));
    new FormGroup({ password: new FormControl(password), confirmPassword: confirmControl });
    confirmControl.setValue(confirm);
    return confirmControl;
  }

  it('should return no error when both values are equal', () => {
    const confirm = confirmControlWith('Abcdef1!', 'Abcdef1!');

    expect(confirm.errors).toBeNull();
  });

  it('should return a mismatch error when the values differ', () => {
    const confirm = confirmControlWith('Abcdef1!', 'Abcdef2!');

    expect(confirm.errors).toEqual({ mismatch: true });
  });

  it('should return no error when the confirm value is empty', () => {
    const confirm = confirmControlWith('Abcdef1!', '');

    expect(confirm.errors).toBeNull();
  });

  it('should return no error when the control has no parent group', () => {
    const standalone = new FormControl('anything', passwordMatchValidator('password'));

    expect(standalone.errors).toBeNull();
  });
});
