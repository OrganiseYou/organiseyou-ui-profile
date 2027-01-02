import { useMemo } from 'react';
import {
  profileError,
  toProfileErrors,
  type ProfileAction,
  type ProfileError,
  type ProfileErrorCode,
  type ProfileField,
} from './errors.js';
import { useProfileText } from './texts.js';

/**
 * What went wrong, kept as it happened (the SDK's error, or the code of a check made here) so that the sentence is
 * written when it is drawn, in the language in use then. A person who changes language sees the refusal change with it.
 */
export type Failure = { raw: unknown } | { code: ProfileErrorCode; retryAfterSeconds?: number };

/** The `ProfileError`s of some failures, in the language in use. */
export function useProfileErrors(
  failures: readonly Failure[],
  action: ProfileAction,
  name: string | undefined,
): ProfileError[] {
  const { t } = useProfileText();
  return useMemo(
    () =>
      failures.flatMap((failure) =>
        'raw' in failure
          ? toProfileErrors(failure.raw, { t, action, name })
          : [profileError(failure.code, { t, action, name }, failure)],
      ),
    [failures, t, action, name],
  );
}

/** Splits the errors of a section into the one for its message box and those that belong to a field. */
export function splitErrors(errors: readonly ProfileError[]): {
  error?: ProfileError;
  fieldErrors: Partial<Record<ProfileField, ProfileError>>;
} {
  const fieldErrors: Partial<Record<ProfileField, ProfileError>> = {};
  let error: ProfileError | undefined;
  for (const entry of errors) {
    if (entry.field === undefined) error ??= entry;
    else fieldErrors[entry.field] ??= entry;
  }
  return { ...(error === undefined ? {} : { error }), fieldErrors };
}
