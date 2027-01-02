import { useCallback, useState } from 'react';
import type { ProfileError, ProfileField } from './errors.js';
import { useSection } from './section.js';
import { newPasswordProblem } from './validation.js';
import type { Failure } from './failures.js';

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
}

export interface PasswordChangeApi {
  /**
   * Changes the password. Checks here first (nothing is sent on a miss): the current password is given, the new one is
   * given, at least 8 characters, and not the current one. This session stays signed in; every other session and token
   * of the person ends. Resolves `true` when the server saved. The hook keeps no password: the values are dropped when
   * the call ends.
   */
  save: (input: PasswordChangeInput) => Promise<boolean>;
  status: 'idle' | 'saving' | 'saved' | 'error';
  /** A problem of the whole section: a wait, a failure of the network (`password_unknown`), no password on the account. */
  error?: ProfileError | undefined;
  /** Problems that belong to one field (`currentPassword`, `newPassword`). */
  fieldErrors: Partial<Record<ProfileField, ProfileError>>;
  errorKey: number;
  waitSeconds: number;
  waitEnded: boolean;
  /** Forgets what is shown (the saved notice, a refusal). */
  reset: () => void;
}

export interface UsePasswordChangeOptions {
  /** Called after the password was changed. */
  onChanged?: () => void;
}

/** The password change: the local checks, the request and what a refusal means. */
export function usePasswordChange(options: UsePasswordChangeOptions = {}): PasswordChangeApi {
  const section = useSection('password');
  const { client, run, fail, clear } = section;
  const [saved, setSaved] = useState(false);
  const { onChanged } = options;

  const save = useCallback(
    async ({ currentPassword, newPassword }: PasswordChangeInput): Promise<boolean> => {
      setSaved(false);
      const failures: Failure[] = [];
      if (currentPassword === '') failures.push({ code: 'current_password_required' });
      const problem = newPasswordProblem(newPassword, currentPassword);
      if (problem !== undefined) {
        failures.push({ code: problem });
      }
      if (failures.length > 0) {
        fail(failures);
        return false;
      }
      const result = await run((signal) =>
        client.account.changePassword({ currentPassword, newPassword }, { signal }),
      );
      if (!result.ok) return false;
      setSaved(true);
      onChanged?.();
      return true;
    },
    [client, run, fail, onChanged],
  );

  const reset = useCallback(() => {
    setSaved(false);
    clear();
  }, [clear]);

  const status: PasswordChangeApi['status'] = section.busy
    ? 'saving'
    : section.errors.length > 0
      ? 'error'
      : saved
        ? 'saved'
        : 'idle';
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
