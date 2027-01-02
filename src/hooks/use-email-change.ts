import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProfileError, ProfileField } from './errors.js';
import type { Failure } from './failures.js';
import { useSection } from './section.js';
import type { PendingEmail, ProfileUser } from './store.js';
import { useProfile } from './use-profile.js';
import { emailProblem } from './validation.js';

/** How often the card may look again while a change waits. */
export const LOOK_AGAIN_MS = 10_000;

export interface EmailChangeInput {
  email: string;
  currentPassword: string;
}

/** What the look-again found: the address changed, the link ran out, or the change was cancelled from elsewhere. */
export type EmailOutcome = 'changed' | 'expired' | 'cancelled_elsewhere';

export interface EmailChangeApi {
  /**
   * Asks for another address: checks here first (nothing is sent on a miss), then a link goes to the new address and
   * the old one is told. It resolves `true` when the server took the request, which it says for an address with an
   * account and for one without: nothing here tells them apart, and the hook must not try. The password is dropped when
   * the call ends.
   */
  request: (input: EmailChangeInput) => Promise<boolean>;
  /** Cancels the change that waits (one `DELETE`). Resolves `true` when the server took it, also when nothing waited. */
  cancel: () => Promise<boolean>;
  status: 'idle' | 'sending' | 'sent' | 'cancelling' | 'cancelled' | 'error';
  /** The address of the last accepted request, as typed (trimmed). */
  sentTo?: string;
  /** The change that waits for its link, as `GET /rest/me` says. While it is set, the hook looks again when the tab comes back. */
  pending?: PendingEmail;
  /** What the last look-again found, and the address it is about. */
  outcome?: EmailOutcome;
  outcomeEmail?: string;
  /** A problem of the whole section: a wait, a failure of the network, a redirect address that is not listed. */
  error?: ProfileError | undefined;
  /** Problems that belong to one field (`email`, `currentPassword`). */
  fieldErrors: Partial<Record<ProfileField, ProfileError>>;
  errorKey: number;
  waitSeconds: number;
  waitEnded: boolean;
  /** Forgets what is shown: the sent or cancelled notice, a refusal, an outcome. */
  reset: () => void;
}

export interface UseEmailChangeOptions {
  /**
   * Where the page of OrganiseYou sends the person after the link is used (sent as `redirect_url`). It must be listed in
   * Settings; without it the page says "You can close this page".
   */
  confirmedUrl?: string;
  /** Called when the server took a request. */
  onRequested?: (user: ProfileUser) => void;
  /** Called when the waiting change was cancelled. */
  onCancelled?: (user: ProfileUser) => void;
}

interface Outcome {
  kind: EmailOutcome;
  email: string;
}

/** The email change: the local checks, the request, the cancel, and the look-again while a change waits. */
export function useEmailChange(options: UseEmailChangeOptions = {}): EmailChangeApi {
  const section = useSection('email');
  const { client, store, run, fail, clear } = section;
  const profile = useProfile();
  const [operation, setOperation] = useState<'request' | 'cancel' | undefined>(undefined);
  const [outcome, setOutcome] = useState<'idle' | 'sent' | 'cancelled'>('idle');
  const [sentTo, setSentTo] = useState<string | undefined>(undefined);
  const [found, setFound] = useState<Outcome | undefined>(undefined);
  const lastLook = useRef(0);
  const { confirmedUrl } = options;

  const callbacks = useRef(options);
  useEffect(() => {
    callbacks.current = options;
  });

  const request = useCallback(
    async ({ email, currentPassword }: EmailChangeInput): Promise<boolean> => {
      const user = store.getSnapshot().user;
      if (user === undefined) return false;
      setOutcome('idle');
      setFound(undefined);
      const failures: Failure[] = [];
      const problem = emailProblem(email, user.email);
      if (problem !== undefined) failures.push({ code: problem });
      if (currentPassword === '') failures.push({ code: 'current_password_required' });
      if (failures.length > 0) {
        fail(failures);
        return false;
      }
      const address = email.trim();
      setOperation('request');
      const result = await run(
        (signal) =>
          client.account.requestEmailChange(
            {
              email: address,
              currentPassword,
              ...(confirmedUrl === undefined ? {} : { redirectUrl: confirmedUrl }),
            },
            { signal },
          ),
        confirmedUrl,
      );
      if (!result.ok) return false;
      setSentTo(address);
      setOutcome('sent');
      // The waiting change, as the server has it (with the time its link runs out)
      lastLook.current = Date.now();
      const after = await store.load(true);
      const now = after ?? store.getSnapshot().user;
      if (now !== undefined) callbacks.current.onRequested?.(now);
      return true;
    },
    [client, store, run, fail, confirmedUrl],
  );

  const cancel = useCallback(async (): Promise<boolean> => {
    setOutcome('idle');
    setFound(undefined);
    setOperation('cancel');
    const result = await run((signal) => client.account.cancelEmailChange({ signal }));
    if (!result.ok) return false;
    store.patchUser({ pendingEmail: null });
    setSentTo(undefined);
    setOutcome('cancelled');
    const user = store.getSnapshot().user;
    if (user !== undefined) callbacks.current.onCancelled?.(user);
    return true;
  }, [client, store, run]);

  // While a change waits, look again when the person comes back to the tab: at most once in 10 seconds
  const user = profile.user;
  const pending = user?.pendingEmail;
  const watching = pending !== undefined;
  const before = useRef<{ pending: PendingEmail | undefined; email: string | undefined }>({
    pending: undefined,
    email: undefined,
  });
  useEffect(() => {
    before.current = { pending, email: user?.email };
  });
  useEffect(() => {
    if (!watching) return;
    const onVisible = (): void => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastLook.current < LOOK_AGAIN_MS) return;
      lastLook.current = now;
      const was = before.current;
      void store.load(true).then((next) => {
        // The change is gone from the person by now, so this effect is gone too: the answer is still used
        if (next === undefined || was.pending === undefined || was.email === undefined) return;
        // Still waiting: nothing to say
        if (next.pendingEmail !== undefined) return;
        const changed = next.email.toLowerCase() !== was.email.toLowerCase();
        if (changed) {
          setFound({ kind: 'changed', email: next.email });
        } else if (
          was.pending.expiresAt !== undefined &&
          Date.now() > was.pending.expiresAt.getTime()
        ) {
          setFound({ kind: 'expired', email: was.pending.email });
        } else {
          setFound({ kind: 'cancelled_elsewhere', email: was.pending.email });
        }
        setOutcome('idle');
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [watching, store]);

  const reset = useCallback(() => {
    setOutcome('idle');
    setFound(undefined);
    clear();
  }, [clear]);

  const status: EmailChangeApi['status'] = section.busy
    ? operation === 'cancel'
      ? 'cancelling'
      : 'sending'
    : section.errors.length > 0
      ? 'error'
      : outcome === 'sent'
        ? 'sent'
        : outcome === 'cancelled'
          ? 'cancelled'
          : 'idle';
  return {
    request,
    cancel,
    status,
    ...(sentTo === undefined ? {} : { sentTo }),
    ...(pending === undefined ? {} : { pending }),
    ...(found === undefined ? {} : { outcome: found.kind, outcomeEmail: found.email }),
    error: section.error,
    fieldErrors: section.fieldErrors,
    errorKey: section.errorKey,
    waitSeconds: section.wait.seconds,
    waitEnded: section.wait.ended,
    reset,
  };
}
