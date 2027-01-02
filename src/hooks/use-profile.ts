import { useClient } from '@organiseyou/ui/core';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { profileError, toProfileErrors, type ProfileError } from './errors.js';
import { accountStoreOf, type ProfileUser, type ReadOnlyReason } from './store.js';
import { useProfileText } from './texts.js';

export interface ProfileApi {
  /**
   * `loading` until `GET /rest/me` has answered, then `ready`; `error` when it could not be read (`error` says why), and
   * `signedOut` when nobody is signed in (inside `<LoginGate>` the gate draws its fallback instead).
   */
  status: 'loading' | 'ready' | 'error' | 'signedOut';
  user?: ProfileUser;
  /** The organisation's name, for "not only in :org". */
  organisationName?: string;
  /**
   * Set when nothing can be changed: the token may not write (`scope`), or a refusal said the account is closed for now
   * (`logged_in_as` during a platform admin's "log in as", `account_blocked`, `organization_blocked`). Draw the values
   * as text, offer no change, and show `error`.
   */
  readOnly?: ReadOnlyReason;
  /** `true` when `readOnly` comes from a refusal a moment ago (say it, with focus), `false` when it was there from the start. */
  refused: boolean;
  /** Why the card cannot be drawn (`status: 'error'`), or why it is read-only (`readOnly`). */
  error?: ProfileError;
  /** Goes up with every new refusal of the whole account, so the box that shows it can take focus again. */
  errorKey: number;
  /** Reads `GET /rest/me` again. */
  refresh: () => Promise<void>;
}

/**
 * The person of the card, read once per client from `oy.account.get()` and shared by every hook and component below:
 * a name saved in one section is seen in the others. `get()` does not change the session's user (`update()` does), so
 * the card is drawn from this answer.
 */
export function useProfile(): ProfileApi {
  const client = useClient();
  const store = accountStoreOf(client);
  const { t } = useProfileText();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const refresh = useCallback(async () => {
    await store.load(false);
  }, [store]);

  const { phase, user, organisationName, canWrite, loadError, lock, errorKey } = snapshot;
  const name = user?.name;
  return useMemo<ProfileApi>(() => {
    const context = { t, action: 'load' as const, name };
    const base = {
      ...(user === undefined ? {} : { user }),
      ...(organisationName === undefined ? {} : { organisationName }),
      errorKey,
      refresh,
    };
    if (phase === 'signedOut') return { ...base, status: 'signedOut', refused: false };
    if (phase === 'failed') {
      const [first] = toProfileErrors(loadError, context);
      // A refusal that says "may not change" is not the answer to a read
      const error =
        first === undefined || first.code === 'read_only' ? profileError('setup', context) : first;
      return { ...base, status: 'error', refused: false, error };
    }
    if (phase !== 'ready') return { ...base, status: 'loading', refused: false };

    if (lock !== undefined) {
      const [first] = toProfileErrors(lock.raw, { ...context, action: 'details' });
      return {
        ...base,
        status: 'ready',
        readOnly: lock.reason,
        refused: true,
        error: first ?? profileError('read_only', context),
      };
    }
    if (!canWrite) {
      return {
        ...base,
        status: 'ready',
        readOnly: 'scope',
        refused: false,
        error: profileError('read_only', context),
      };
    }
    return { ...base, status: 'ready', refused: false };
  }, [phase, user, organisationName, canWrite, loadError, lock, errorKey, t, name, refresh]);
}
