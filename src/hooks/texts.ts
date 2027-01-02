import {
  baseLanguage,
  defineTexts,
  formatText,
  useText,
  type TextApi,
  type TextOverrides,
} from '@organiseyou/ui/core';
import { createContext, use, useMemo } from 'react';
import { developerWarning } from './dev.js';
import { en } from './locales/en.js';

/**
 * The texts of the profile (`profile.*`). English is in the package (it is the fallback, and must be there at the first
 * draw); each other language loads when it is chosen.
 */
export const profileTexts = defineTexts('profile', {
  en,
  de: () => import('./locales/de.js'),
  es: () => import('./locales/es.js'),
  fr: () => import('./locales/fr.js'),
  it: () => import('./locales/it.js'),
  nl: () => import('./locales/nl.js'),
  pt: () => import('./locales/pt.js'),
});

/** One key of the profile's texts. */
export type ProfileTextKey = keyof typeof en;

/** The `texts` of one `<Profile>`: they come before the provider's own and the package's. Set by the component. */
export const ProfileTextOverrides = createContext<TextOverrides | undefined>(undefined);

const warned = new Set<string>();

/** An empty text is never shown (a button with no words, an error that says nothing): the package's text stands. */
function warnEmpty(key: string): void {
  if (warned.has(key)) return;
  warned.add(key);
  developerWarning(
    `The text "${key}" is empty, so the package's own text is shown instead. To reword it, give it words.`,
  );
}

/**
 * `useText()`, with the texts of the profile registered and the `texts` of the nearest `<Profile>` applied first: the
 * override in the language in use, then the provider's overrides, the package's text in the language, its English text,
 * then the key. An empty override counts as none (the one-account line of D1400 cannot be emptied away).
 */
export function useProfileText(): TextApi {
  // Naming the registration keeps it when a bundler drops modules that only run for their effect
  void profileTexts.namespace;
  const api = useText();
  const overrides = use(ProfileTextOverrides);
  return useMemo<TextApi>(() => {
    const language = baseLanguage(api.locale);
    return {
      ...api,
      t: (key, params) => {
        const own = overrides?.[api.locale]?.[key] ?? overrides?.[language]?.[key];
        if (own !== undefined) {
          if (own.trim() !== '') return formatText(own, params, api.locale);
          warnEmpty(key);
        }
        const text = api.t(key, params);
        if (text.trim() !== '') return text;
        // The provider's own override was empty: English is what is in the package at the first draw
        warnEmpty(key);
        const fallback = (en as Record<string, string>)[key];
        return fallback === undefined ? key : formatText(fallback, params, 'en');
      },
    };
  }, [api, overrides]);
}
