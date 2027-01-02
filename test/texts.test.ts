import { SUPPORTED_LANGUAGES } from '@organiseyou/ui/core';
import { describe, expect, it } from 'vitest';
import { isProfileLanguage, PROFILE_LANGUAGES } from '../src/hooks/languages.js';
import { profileTexts } from '../src/hooks/texts.js';

const LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt'] as const;

/** The `:placeholders` of a text. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/:[a-z]+/g)].map((match) => match[0]).sort();
}

async function catalogue(language: string): Promise<Record<string, string>> {
  if (language === 'en') {
    return ((await import('../src/hooks/locales/en.js')) as { en: Record<string, string> }).en;
  }
  return (
    (await import(`../src/hooks/locales/${language}.ts`)) as { default: Record<string, string> }
  ).default;
}

describe('the profile texts (ux-profile.md criterion 41)', () => {
  it('exist in seven languages, with the same keys and the same placeholders', async () => {
    void profileTexts.namespace;
    const en = await catalogue('en');
    const keys = Object.keys(en);
    expect(keys.length).toBeGreaterThan(75);
    for (const language of LANGUAGES) {
      const texts = await catalogue(language);
      expect(Object.keys(texts).sort(), language).toEqual([...keys].sort());
      for (const key of keys) {
        expect(placeholders(texts[key] ?? ''), `${language} ${key}`).toEqual(
          placeholders(en[key] ?? ''),
        );
        expect(texts[key]?.trim(), `${language} ${key}`).not.toBe('');
        // Every key is in the profile's own namespace
        expect(key.startsWith('profile.'), key).toBe(true);
      }
    }
  });

  it('has every key of ux-profile.md section 6.1', async () => {
    const en = await catalogue('en');
    for (const key of [
      'profile.common.loading',
      'profile.common.try_again',
      'profile.common.show_password',
      'profile.common.hide_password',
      'profile.card.title',
      'profile.card.one_account',
      'profile.card.one_account_no_org',
      'profile.card.signed_out',
      'profile.card.read_only_scope',
      'profile.details.title',
      'profile.details.name',
      'profile.details.language',
      'profile.details.language_hint',
      'profile.details.language_not_chosen',
      'profile.details.submit',
      'profile.details.submitting',
      'profile.details.saved',
      'profile.details.nothing_changed',
      'profile.email.title',
      'profile.email.current',
      'profile.email.change',
      'profile.email.new',
      'profile.email.new_hint',
      'profile.email.current_password',
      'profile.email.current_password_hint',
      'profile.email.submit',
      'profile.email.submitting',
      'profile.email.keep',
      'profile.email.sent_title',
      'profile.email.sent_body',
      'profile.email.sent_old',
      'profile.email.sent_help',
      'profile.email.resend',
      'profile.email.pending',
      'profile.email.cancel_change',
      'profile.email.cancelling',
      'profile.email.cancelled',
      'profile.email.cancelled_elsewhere',
      'profile.email.expired',
      'profile.email.changed',
      'profile.password.title',
      'profile.password.change',
      'profile.password.current',
      'profile.password.new',
      'profile.password.hint',
      'profile.password.consequence',
      'profile.password.submit',
      'profile.password.submitting',
      'profile.password.keep',
      'profile.password.saved',
      'profile.no_password.text',
      'profile.errors.name_required',
      'profile.errors.name_too_long',
      'profile.errors.name_refused',
      'profile.errors.locale_refused',
      'profile.errors.email_required',
      'profile.errors.email_invalid',
      'profile.errors.email_too_long',
      'profile.errors.email_same',
      'profile.errors.email_refused',
      'profile.errors.current_password_required',
      'profile.errors.current_password_wrong',
      'profile.errors.new_password_required',
      'profile.errors.password_too_short',
      'profile.errors.password_same',
      'profile.errors.password_refused',
      'profile.errors.password_unknown',
      'profile.errors.invalid_redirect',
      'profile.errors.logged_in_as',
      'profile.errors.rate_limited',
      'profile.errors.rate_limited_over',
      'profile.time.minutes',
      'profile.time.seconds',
      'profile.errors.account_blocked',
      'profile.errors.account_blocked_no_contact',
      'profile.errors.organization_blocked',
      'profile.errors.organization_blocked_no_contact',
      'profile.errors.setup',
      'profile.errors.network',
      'profile.errors.server',
    ]) {
      expect(en[key], key).toBeTruthy();
    }
    // D1421: explain only, no "send me a link" button
    expect(Object.keys(en).filter((key) => key.startsWith('profile.no_password.'))).toEqual([
      'profile.no_password.text',
    ]);
  });

  it('gives a plural text two forms in every language', async () => {
    const en = await catalogue('en');
    const plural = Object.keys(en).filter((key) => (en[key] ?? '').includes(' | '));
    expect(plural.sort()).toEqual(['profile.time.minutes', 'profile.time.seconds']);
    for (const language of LANGUAGES.filter((code) => code !== 'en')) {
      const texts = await catalogue(language);
      for (const key of plural) {
        expect((texts[key] ?? '').split(' | '), `${language} ${key}`).toHaveLength(2);
      }
    }
  });

  it('say "email" in running text and "organisation" with an s, in English', async () => {
    const en = await catalogue('en');
    const all = Object.values(en).join('\n');
    expect(all).not.toMatch(/e-mail/i);
    expect(all).not.toMatch(/organization/i);
    expect(all).not.toMatch(/\blog in\b/);
  });

  it('are registered for the seven languages', () => {
    expect([...profileTexts.languages].sort()).toEqual([...LANGUAGES]);
  });
});

describe('the languages of an account', () => {
  it('are the seven of the platform, by their own names, in the order of the server', () => {
    expect(PROFILE_LANGUAGES.map((language) => [language.code, language.name])).toEqual([
      ['en', 'English'],
      ['nl', 'Nederlands'],
      ['de', 'Deutsch'],
      ['fr', 'Français'],
      ['es', 'Español'],
      ['it', 'Italiano'],
      ['pt', 'Português'],
    ]);
    // The same seven the shared texts have
    expect(PROFILE_LANGUAGES.map((language) => language.code).sort()).toEqual([
      ...SUPPORTED_LANGUAGES,
    ]);
  });

  it('knows whether a locale is one of them', () => {
    expect(isProfileLanguage('nl')).toBe(true);
    expect(isProfileLanguage('sv')).toBe(false);
    expect(isProfileLanguage(null)).toBe(false);
  });
});
