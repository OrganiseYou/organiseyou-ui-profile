/** The longest email address the server takes (RFC 5321 allows 254). */
export const MAX_EMAIL_LENGTH = 254;
/** The longest name the server takes. */
export const MAX_NAME_LENGTH = 255;
/** The shortest password the server accepts when it is chosen. */
export const MIN_NEW_PASSWORD_LENGTH = 8;

/** The number of characters as the server counts them (a character outside the basic plane is one). */
function length(value: string): number {
  return [...value].length;
}

export type NameProblem = 'name_required' | 'name_too_long';
export type EmailProblem = 'email_required' | 'email_invalid' | 'email_too_long' | 'email_same';
export type NewPasswordProblem = 'new_password_required' | 'password_too_short' | 'password_same';

/** What is wrong with a name, checked here before anything is sent; `undefined` when nothing is. */
export function nameProblem(value: string): NameProblem | undefined {
  const name = value.trim();
  if (name === '') return 'name_required';
  if (length(name) > MAX_NAME_LENGTH) return 'name_too_long';
  return undefined;
}

/** What is wrong with a new email address; `current` is the address the person signs in with now. */
export function emailProblem(value: string, current: string): EmailProblem | undefined {
  const email = value.trim();
  if (email === '') return 'email_required';
  if (length(email) > MAX_EMAIL_LENGTH) return 'email_too_long';
  if (!email.includes('@')) return 'email_invalid';
  if (email.toLowerCase() === current.trim().toLowerCase()) return 'email_same';
  return undefined;
}

/** What is wrong with a new password against the current one. */
export function newPasswordProblem(
  newPassword: string,
  currentPassword: string,
): NewPasswordProblem | undefined {
  if (newPassword === '') return 'new_password_required';
  if (length(newPassword) < MIN_NEW_PASSWORD_LENGTH) return 'password_too_short';
  if (newPassword === currentPassword) return 'password_same';
  return undefined;
}
