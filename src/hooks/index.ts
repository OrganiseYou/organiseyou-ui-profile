// `@organiseyou/ui-profile/hooks`: the profile without markup. Nothing here reaches Astryx or `@organiseyou/ui`'s controls:
// it imports `@organiseyou/ui/core` only, so a customer with their own design system never loads either.
export {
  explainToDeveloper,
  isLockingCode,
  profileError,
  toProfileErrors,
  waitText,
  LOCKING_CODES,
  type LockingCode,
  type ProfileAction,
  type ProfileContact,
  type ProfileError,
  type ProfileErrorCode,
  type ProfileErrorContext,
  type ProfileField,
} from './errors.js';
export { isProfileLanguage, PROFILE_LANGUAGES, type ProfileLanguageCode } from './languages.js';
export { formatMoment } from './time.js';
export { profileTexts, useProfileText, type ProfileTextKey } from './texts.js';
export type { PendingEmail, ProfileUser, ReadOnlyReason } from './store.js';
export {
  emailProblem,
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MIN_NEW_PASSWORD_LENGTH,
  nameProblem,
  newPasswordProblem,
  type EmailProblem,
  type NameProblem,
  type NewPasswordProblem,
} from './validation.js';
export { useProfile, type ProfileApi } from './use-profile.js';
export {
  useProfileDetails,
  type ProfileDetailsApi,
  type ProfileDetailsInput,
  type UseProfileDetailsOptions,
} from './use-profile-details.js';
export {
  LOOK_AGAIN_MS,
  useEmailChange,
  type EmailChangeApi,
  type EmailChangeInput,
  type EmailOutcome,
  type UseEmailChangeOptions,
} from './use-email-change.js';
export {
  usePasswordChange,
  type PasswordChangeApi,
  type PasswordChangeInput,
  type UsePasswordChangeOptions,
} from './use-password-change.js';
