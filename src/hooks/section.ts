import { useClient, useText } from '@organiseyou/ui/core';
import type { OrganiseYou } from '@organiseyou/sdk';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  explainToDeveloper,
  isLockingCode,
  isSignedOutError,
  toProfileErrors,
  type ProfileAction,
  type ProfileError,
} from './errors.js';
import { splitErrors, useProfileErrors, type Failure } from './failures.js';
import { useAccountStore, type AccountStore } from './store.js';
import { useProfileText } from './texts.js';
import { useWait, type Wait } from './use-wait.js';

/** What every section (name and language, email, password) does the same way: one request at a time, and its refusals. */
export interface Section {
  client: OrganiseYou;
  store: AccountStore;
  /** `setLocale` of the provider's texts. */
  setLocale: (locale: string) => void;
  busy: boolean;
  /** Every error now, in the language in use. */
  errors: ProfileError[];
  error?: ProfileError | undefined;
  fieldErrors: ReturnType<typeof splitErrors>['fieldErrors'];
  errorKey: number;
  wait: Wait;
  /** Shows the result of a check made here. Nothing is sent. */
  fail: (failures: readonly Failure[]) => void;
  /** Forgets what is shown, except a wait that still runs. */
  clear: () => void;
  /**
   * Runs one call. A press while one runs, or while the wait after `rate_limited` runs, sends nothing. A refusal is kept
   * for the hook to show; one that closes the whole account is also given to the card.
   */
  run: <T>(
    task: (signal: AbortSignal) => Promise<T>,
    address?: string,
  ) => Promise<{ ok: true; value: T } | { ok: false }>;
}

interface State {
  failures: readonly Failure[];
  key: number;
}

/** The request state that the hooks of the sections share. */
export function useSection(action: ProfileAction): Section {
  const client = useClient();
  const store = useAccountStore();
  // A section hook used on its own still needs the person: this is what starts the one read of `GET /rest/me`
  const { user } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { t } = useProfileText();
  const { setLocale } = useText();
  const wait = useWait();
  const running = useRef<AbortController | undefined>(undefined);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<State>({ failures: [], key: 0 });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      running.current?.abort();
    };
  }, []);

  const fail = useCallback((failures: readonly Failure[]) => {
    setState((current) => ({ failures, key: current.key + 1 }));
  }, []);

  const clear = useCallback(() => {
    setState((current) => (current.failures.length === 0 ? current : { ...current, failures: [] }));
  }, []);

  const waiting = wait.seconds > 0;
  const run = useCallback(
    async <T>(
      task: (signal: AbortSignal) => Promise<T>,
      address?: string,
    ): Promise<{ ok: true; value: T } | { ok: false }> => {
      if (running.current !== undefined) return { ok: false };
      if (waiting) {
        // The button stays pressable: the press shows the refusal again and sends nothing
        setState((current) => ({ ...current, key: current.key + 1 }));
        return { ok: false };
      }
      const controller = new AbortController();
      running.current = controller;
      setBusy(true);
      setState((current) => ({ ...current, failures: [] }));
      try {
        const value = await task(controller.signal);
        return { ok: true, value };
      } catch (error) {
        if (controller.signal.aborted || isSignedOutError(error)) return { ok: false };
        const name = store.getSnapshot().user?.name;
        const refusals = toProfileErrors(error, { t, action, name });
        explainToDeveloper(refusals, address);
        const limited = refusals.find((refusal) => refusal.code === 'rate_limited');
        if (limited !== undefined) wait.start(limited.retryAfterSeconds ?? 60);
        for (const refusal of refusals)
          if (isLockingCode(refusal.code)) store.lock(refusal.code, error);
        // The account has no password after all (what `GET /rest/me` said was missing or old): every section knows now
        if (refusals.some((refusal) => refusal.code === 'no_password'))
          store.patchUser({ hasPassword: false });
        if (mounted.current)
          setState((current) => ({ failures: [{ raw: error }], key: current.key + 1 }));
        return { ok: false };
      } finally {
        if (running.current === controller) running.current = undefined;
        if (mounted.current) setBusy(false);
      }
    },
    [action, store, t, wait, waiting],
  );

  const all = useProfileErrors(state.failures, action, user?.name);
  // After the wait the refusal of the wait is not shown any more ("You can try again now" takes its place)
  const errors = wait.ended ? all.filter((error) => error.code !== 'rate_limited') : all;
  const { error, fieldErrors } = splitErrors(errors);

  return {
    client,
    store,
    setLocale,
    busy,
    errors,
    error,
    fieldErrors,
    errorKey: state.key,
    wait,
    fail,
    clear,
    run,
  };
}
