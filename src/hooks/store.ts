import type { Me, OrganiseYou, SessionState } from '@organiseyou/sdk';
import { useClient } from '@organiseyou/ui/core';
import { developerWarning } from './dev.js';
import {
  explainToDeveloper,
  isLockingCode,
  isSignedOutError,
  toProfileErrors,
  type ProfileErrorCode,
} from './errors.js';

/** An address change that waits for the link mailed to the new address. */
export interface PendingEmail {
  email: string;
  /** When the link stops working; absent when the server's time could not be read. */
  expiresAt?: Date;
}

/** The person as the card shows them. */
export interface ProfileUser {
  id: string;
  name: string;
  /** The address the person signs in with: it changes only when the link to the new address is opened. */
  email: string;
  /** One of the seven languages, or `null` for an account that never chose one. */
  locale: string | null;
  /** `false` for an account that signed up with Google or Microsoft. An older server does not say: then `true`. */
  hasPassword: boolean;
  pendingEmail?: PendingEmail;
}

/** Why nothing can be changed: the token lacks `rest:write`, or a refusal said the whole account is closed. */
export type ReadOnlyReason = 'scope' | 'logged_in_as' | 'account_blocked' | 'organization_blocked';

export interface Lock {
  reason: ReadOnlyReason;
  /** What the SDK threw, to write the sentence in the language in use. */
  raw: unknown;
}

export interface Snapshot {
  phase: 'idle' | 'loading' | 'ready' | 'failed' | 'signedOut';
  user?: ProfileUser;
  organisationName?: string;
  /** Whether the token may write (`rest:write`). */
  canWrite: boolean;
  /** What the SDK threw when the card could not be loaded. */
  loadError?: unknown;
  lock?: Lock;
  /** Goes up on every new refusal of the whole account, so the box that shows it takes focus again. */
  errorKey: number;
}

const INITIAL: Snapshot = { phase: 'idle', canWrite: true, errorKey: 0 };

function parseDate(value: string): Date | undefined {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** The answer of `GET /rest/me` as the card uses it. A missing field of an older server has its safe reading. */
export function readMe(me: Me): {
  user: ProfileUser;
  organisationName: string;
  canWrite: boolean;
} {
  const pending = me.user.pending_email;
  const expiresAt =
    pending === null || pending === undefined ? undefined : parseDate(pending.expires_at);
  return {
    user: {
      id: me.user.id,
      name: me.user.name,
      email: me.user.email,
      locale: me.user.locale ?? null,
      hasPassword: me.user.has_password ?? true,
      ...(pending === null || pending === undefined
        ? {}
        : {
            pendingEmail: {
              email: pending.email,
              ...(expiresAt === undefined ? {} : { expiresAt }),
            },
          }),
    },
    organisationName: me.organization.name,
    canWrite: me.scopes.includes('rest:write'),
  };
}

const LOCK_OF: Record<string, ReadOnlyReason> = {
  logged_in_as: 'logged_in_as',
  account_blocked: 'account_blocked',
  organization_blocked: 'organization_blocked',
  read_only: 'scope',
};

/**
 * What the profile keeps once per client, outside React: the person as `GET /rest/me` gave them, and whether the whole
 * account is closed to changes. Every hook and the card read this one copy, so a section that saves, or is refused,
 * is seen by the others. It is shared by everything that asks for it at the same time, and dropped (with the request
 * in flight) shortly after the last one lets go, so the next card starts with a fresh read. It holds no password.
 */
export class AccountStore {
  readonly #client: OrganiseYou;
  #snapshot: Snapshot = INITIAL;
  readonly #listeners = new Set<() => void>();
  #count = 0;
  #stopSession: (() => void) | undefined;
  #generation = 0;
  #controller: AbortController | undefined;
  #teardown: ReturnType<typeof setTimeout> | undefined;

  constructor(client: OrganiseYou) {
    this.#client = client;
  }

  readonly getSnapshot = (): Snapshot => this.#snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    this.#count += 1;
    this.#start();
    return () => {
      this.#listeners.delete(listener);
      this.#count -= 1;
      if (this.#count === 0) this.#scheduleTeardown();
    };
  };

  #set(next: Partial<Snapshot>): void {
    this.#snapshot = { ...this.#snapshot, ...next };
    for (const listener of [...this.#listeners]) listener();
  }

  #start(): void {
    if (this.#teardown !== undefined) {
      clearTimeout(this.#teardown);
      this.#teardown = undefined;
    }
    if (this.#stopSession !== undefined) return;
    this.#stopSession = this.#client.session.onChange((state) => {
      this.#onSession(state);
    });
    // The SDK's `restore()` is safe to repeat: inside the login's gate the session is read already
    const generation = this.#generation;
    this.#client.session.restore().then(
      () => {
        if (generation === this.#generation) this.#decide(this.#client.session.state);
      },
      (error: unknown) => {
        developerWarning(
          'The stored session could not be read; the person starts signed out.',
          error,
        );
        if (generation === this.#generation) this.#decide(this.#client.session.state);
      },
    );
  }

  /** React draws twice in StrictMode: the drop waits a tick, so that a second subscription keeps what was started. */
  #scheduleTeardown(): void {
    this.#teardown = setTimeout(() => {
      this.#teardown = undefined;
      if (this.#count > 0) return;
      this.#stopSession?.();
      this.#stopSession = undefined;
      this.#controller?.abort();
      this.#controller = undefined;
      this.#generation += 1;
      this.#snapshot = INITIAL;
    }, 0);
  }

  #decide(state: SessionState): void {
    if (state.status !== 'signedIn') {
      if (this.#snapshot.phase !== 'signedOut') this.#set({ ...INITIAL, phase: 'signedOut' });
      return;
    }
    if (this.#snapshot.phase === 'idle' || this.#snapshot.phase === 'signedOut') void this.load();
  }

  #onSession(state: SessionState): void {
    if (state.status !== 'signedIn') {
      this.#controller?.abort();
      this.#generation += 1;
      this.#set({ ...INITIAL, phase: 'signedOut', errorKey: this.#snapshot.errorKey });
      return;
    }
    const known = this.#snapshot.user;
    // A new person signed in (or the same one after signing out). A change of the name by `update()` is not that.
    if (known === undefined ? this.#snapshot.phase !== 'loading' : known.id !== state.user.id) {
      void this.load();
    }
  }

  /**
   * Reads `GET /rest/me`. `quiet` keeps what is drawn while it runs and ignores a failure (the look-again of a waiting
   * address change); without it the card shows its loading state and its failure. Resolves with the person.
   */
  async load(quiet = false): Promise<ProfileUser | undefined> {
    this.#controller?.abort();
    const controller = new AbortController();
    this.#controller = controller;
    const generation = ++this.#generation;
    if (!quiet) this.#set({ phase: 'loading' });
    try {
      // `get()` does not change the session's user (only `update()` does): the card is drawn from this answer
      const me = await this.#client.account.get({ signal: controller.signal });
      if (generation !== this.#generation) return undefined;
      const read = readMe(me);
      this.#set({
        phase: 'ready',
        user: read.user,
        organisationName: read.organisationName,
        canWrite: read.canWrite,
        loadError: undefined,
      });
      return read.user;
    } catch (error) {
      if (generation !== this.#generation || controller.signal.aborted) return undefined;
      if (isSignedOutError(error)) return undefined;
      if (!quiet) {
        // Said to the developer once, in English (the sentence is not needed for that)
        explainToDeveloper(toProfileErrors(error, { t: (key) => key, action: 'load' }));
        this.#set({ phase: 'failed', loadError: error });
      }
      return undefined;
    }
  }

  /** Puts what a save answered into the person, so every section shows it. */
  patchUser(
    patch: Partial<Omit<ProfileUser, 'pendingEmail'>> & { pendingEmail?: PendingEmail | null },
  ): void {
    const user = this.#snapshot.user;
    if (user === undefined) return;
    const { pendingEmail, ...rest } = patch;
    const next: ProfileUser = { ...user, ...rest };
    if (pendingEmail !== undefined) {
      if (pendingEmail === null) delete next.pendingEmail;
      else next.pendingEmail = pendingEmail;
    }
    this.#set({ user: next });
  }

  /**
   * A refusal that concerns the whole account (the profile is closed for a "log in as" session, a blocked account or
   * organisation, a token that may not write): every section turns read-only and the card says why, once.
   */
  lock(code: ProfileErrorCode, raw: unknown): void {
    if (!isLockingCode(code)) return;
    const reason = LOCK_OF[code];
    if (reason === undefined) return;
    const current = this.#snapshot.lock;
    if (current?.reason === reason) return;
    this.#set({ lock: { reason, raw }, errorKey: this.#snapshot.errorKey + 1 });
  }
}

const stores = new WeakMap<object, AccountStore>();

/** The one store of a client. */
export function accountStoreOf(client: OrganiseYou): AccountStore {
  let store = stores.get(client);
  if (store === undefined) {
    store = new AccountStore(client);
    stores.set(client, store);
  }
  return store;
}

/** The store of the client of the nearest provider. */
export function useAccountStore(): AccountStore {
  return accountStoreOf(useClient());
}
