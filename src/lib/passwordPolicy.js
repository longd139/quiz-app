/**
 * Password policy validation shared across Login / Change Password / Admin User Management.
 */
export function validatePasswordStrength(password) {
  if (!password || password.length < 6) {
    return 'Mật khẩu phải có ít nhất 6 ký tự.';
  }
  return null;
}
