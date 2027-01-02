import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProfileError, ProfileField } from './errors.js';
import { isProfileLanguage } from './languages.js';
import { useSection } from './section.js';
import type { ProfileUser } from './store.js';
import { nameProblem } from './validation.js';

/** What to save. Leave a key out to leave it alone; only what differs from the person now is sent. */
export interface ProfileDetailsInput {
  name?: string;
  /** One of the seven languages. `''` and `null` mean "not chosen", which changes nothing. */
  locale?: string | null;
}

export interface ProfileDetailsApi {
  /**
   * Saves the name and/or the language. Sends only what differs from `useProfile().user`, with the trimmed name; when
   * nothing differs it sends nothing and the status is `unchanged`. Resolves `true` when the server saved.
   */
  save: (input: ProfileDetailsInput) => Promise<boolean>;
  status: 'idle' | 'saving' | 'saved' | 'unchanged' | 'error';
  /** A problem of the whole section (a wait, a failure of the network): for its message box. */
  error?: ProfileError | undefined;
  /** Problems that belong to one field (`name`, `locale`). */
  fieldErrors: Partial<Record<ProfileField, ProfileError>>;
  /** Goes up with every submit, so the box that shows a refusal takes focus again. */
  errorKey: number;
  /** Seconds left of the wait after `rate_limited`; 0 when there is none. */
  waitSeconds: number;
  /** `true` once a wait has run out ("You can try again now"). */
  waitEnded: boolean;
  /** Forgets what is shown (a saved notice, a refusal). */
  reset: () => void;
}

export interface UseProfileDetailsOptions {
  /** Called with the person as they are now, after a save. */
  onSaved?: (user: ProfileUser) => void;
  /** Called with the new language after a save that changed it. */
  onLocaleSaved?: (locale: string) => void;
}

/**
 * Name and language: the local checks, the request and what a refusal means. A saved language sets the provider's
 * language too, when the customer gave the provider no `locale` (else the provider ignores it, and `onLocaleSaved` lets
 * the page decide).
 */
export function useProfileDetails(options: UseProfileDetailsOptions = {}): ProfileDetailsApi {
  const section = useSection('details');
  const { client, store, setLocale, run, fail, clear } = section;
  const [outcome, setOutcome] = useState<'idle' | 'saved' | 'unchanged'>('idle');
  const callbacks = useRef(options);
  useEffect(() => {
    callbacks.current = options;
  });

  const save = useCallback(
    async (input: ProfileDetailsInput): Promise<boolean> => {
      const user = store.getSnapshot().user;
      if (user === undefined) return false;
      setOutcome('idle');

      const changes: { name?: string; locale?: string } = {};
      if (input.name !== undefined) {
        const problem = nameProblem(input.name);
        if (problem !== undefined) {
          fail([{ code: problem }]);
          return false;
        }
        const name = input.name.trim();
        if (name !== user.name) changes.name = name;
      }
      if (input.locale !== undefined && input.locale !== null && input.locale !== '') {
        if (!isProfileLanguage(input.locale)) {
          fail([{ code: 'locale_refused' }]);
          return false;
        }
        if (input.locale !== user.locale) changes.locale = input.locale;
      }
      if (changes.name === undefined && changes.locale === undefined) {
        clear();
        setOutcome('unchanged');
        return false;
      }

      const result = await run((signal) => client.account.update(changes, { signal }));
      if (!result.ok) return false;
      const saved = result.value;
      store.patchUser({ name: saved.name, email: saved.email, locale: saved.locale });
      setOutcome('saved');
      const after = store.getSnapshot().user;
      if (changes.locale !== undefined && saved.locale !== null) {
        setLocale(saved.locale);
        callbacks.current.onLocaleSaved?.(saved.locale);
      }
      if (after !== undefined) callbacks.current.onSaved?.(after);
      return true;
    },
    [client, store, setLocale, run, fail, clear],
  );

  const reset = useCallback(() => {
    setOutcome('idle');
    clear();
  }, [clear]);

  const status: ProfileDetailsApi['status'] = section.busy
    ? 'saving'
    : section.errors.length > 0
      ? 'error'
      : outcome;
  return {
    save,
    status,
    error: section.error,
    fieldErrors: section.fieldErrors,
    errorKey: section.errorKey,
    waitSeconds: section.wait.seconds,
    waitEnded: section.wait.ended,
    reset,
  };
}
