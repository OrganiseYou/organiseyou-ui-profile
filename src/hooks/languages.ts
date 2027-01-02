/**
 * The languages of an account, each by its own name, in the order the server lists them (`AccountLanguages::options()`,
 * from the platform's supported locales). The account's `locale` is one of these seven, or none.
 */
export const PROFILE_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
] as const;

export type ProfileLanguageCode = (typeof PROFILE_LANGUAGES)[number]['code'];

/** Whether a locale is one of the seven the server accepts. */
export function isProfileLanguage(
  locale: string | null | undefined,
): locale is ProfileLanguageCode {
  return PROFILE_LANGUAGES.some((language) => language.code === locale);
}
