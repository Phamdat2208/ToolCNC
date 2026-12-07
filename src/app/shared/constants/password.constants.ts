/**
 * Password policy shared by registration and password reset.
 * Must stay in sync with PasswordRules.PASSWORD_REGEX on the backend.
 */
export const PASSWORD_PATTERN =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

export const PASSWORD_RULE_MESSAGE =
  'Mật khẩu phải ít nhất 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.';
