// A fake OrganiseYou server for the example app, the browser tests and the hooks-only test. It speaks the routes that the
// SDK, the login and the profile call: the sign-in (a refresh token is spent once, and a spent one that comes back ends its
// whole grant, D94), `GET /rest/me` with the profile fields and the four profile calls, with the refusals the real server
// gives. A password change ends every other session of the person and keeps the one that made it. It never reaches a
// network. Tokens and passwords are made when the server is made, so no file holds a credential.
import { randomBytes } from 'node:crypto';

export const FAKE_PORT = 4032;
export const FAKE_BASE_URL = `http://localhost:${FAKE_PORT}/api/acme`;
/** The origins of the example app (preview and dev server): where a reset link or a confirmed address may land. */
export const ALLOWED_ORIGINS = ['http://localhost:4185', 'http://localhost:5195'];
export const SUPPORT_EMAIL = 'support@example.test';

/** The languages the server accepts, in its order. */
export const LANGUAGES = ['en', 'nl', 'de', 'fr', 'es', 'it', 'pt'];

/** @typedef {(input: string, init: RequestInit) => Promise<Response>} FetchLike */

/**
 * @typedef {{
 *   id: string, name: string, email: string, locale: string | null, password: string | undefined,
 *   pending: { email: string, expires_at: string } | undefined, scopes: string[],
 * }} Account
 */

/** @param {unknown} body @param {number} [status] @param {Record<string, string>} [headers] */
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

/** @param {'oyo' | 'oyr' | 'oyc'} prefix */
function token(prefix) {
  return `${prefix}_${randomBytes(32).toString('base64url')}`;
}

/** @param {string | undefined} body @returns {Record<string, string>} */
function readBody(body) {
  if (typeof body !== 'string' || body === '') return {};
  try {
    return JSON.parse(body);
  } catch {
    return Object.fromEntries(new URLSearchParams(body));
  }
}

/** @param {string} field @param {string} message */
function invalid(field, message) {
  return json({ error: 'validation_failed', message, errors: { [field]: [message] } }, 422);
}

/** What the next write is refused with, once, so that a test can see the refusal on screen. */
/** @typedef {'limited' | 'logged-in-as' | 'account-blocked' | 'organization-blocked' | 'failing' | 'offline' | 'offline-again'} Refusal */

/**
 * @param {{ organisationName?: string, ttlSeconds?: number }} [settings]
 */
export function createFakeServer(settings = {}) {
  /** @type {Record<string, Account>} */
  const accounts = {};
  /** @param {Partial<Account> & { id: string, email: string }} init */
  function addAccount(init) {
    accounts[init.email] = {
      name: 'Mira Member',
      locale: null,
      password: randomBytes(9).toString('base64url'),
      pending: undefined,
      scopes: ['rest:read', 'rest:write'],
      ...init,
    };
  }
  /** The demo person: no language chosen yet. */
  const DEMO = { id: 'usr_1', name: 'Mira Member', email: 'mira@example.test' };
  addAccount({ ...DEMO });
  const demo = accounts[DEMO.email];

  /** One refresh chain per sign-in: the token that may be used next, whether the grant was ended, the current access token. */
  /** @type {Map<string, { current: string, revoked: boolean, email: string, access: string }>} */
  const grants = new Map();
  /** @type {Map<string, string>} */
  const owner = new Map();
  /** @type {Set<string>} */
  const spent = new Set();
  /** Access token → grant id. */
  /** @type {Map<string, string>} */
  const accessOwner = new Map();
  const ttlSeconds = settings.ttlSeconds ?? 1800;
  /** @type {Refusal | undefined} */
  let refusal;
  let slowMs = 0;
  /** @type {{ method: string, path: string, body: unknown }[]} */
  let calls = [];

  /** @param {string} email @param {string} [previous] the refresh token this one replaces */
  function pair(email, previous) {
    const account = accounts[email];
    let id = previous === undefined ? undefined : owner.get(previous);
    if (previous !== undefined) spent.add(previous);
    if (id === undefined) id = token('oyc');
    const refresh = token('oyr');
    const access = token('oyo');
    grants.set(id, { current: refresh, revoked: false, email, access });
    owner.set(refresh, id);
    accessOwner.set(access, id);
    return {
      access_token: access,
      token_type: 'Bearer',
      expires_in: ttlSeconds,
      refresh_token: refresh,
      scope: account?.scopes.join(' ') ?? 'rest:read rest:write',
      user: { id: account?.id ?? DEMO.id, name: account?.name ?? DEMO.name, email },
    };
  }

  /** @param {string} refresh */
  function usable(refresh) {
    const id = owner.get(refresh);
    const grant = id === undefined ? undefined : grants.get(id);
    if (grant === undefined || id === undefined) return undefined;
    if (grant.revoked) return undefined;
    if (spent.has(refresh) || grant.current !== refresh) {
      grant.revoked = true;
      return undefined;
    }
    return grant;
  }

  const invalidCredentials = () =>
    json({ error: 'invalid_credentials', message: 'The credentials are not valid.' }, 401);

  /**
   * A sign-in belongs to the person, not to the address: when the address changes, the sessions they have follow it (as
   * the real server's tokens follow the user), so the tab that comes back after the change still works.
   * @param {string} from @param {string} to
   */
  function moveGrants(from, to) {
    for (const grant of grants.values()) if (grant.email === from) grant.email = to;
  }

  /** @param {string} url */
  function allowed(url) {
    try {
      return ALLOWED_ORIGINS.includes(new URL(url).origin);
    } catch {
      return false;
    }
  }

  /** The person and grant of a request, or `undefined` when the access token is not (or no longer) one. */
  /** @param {RequestInit} init */
  function session(init) {
    const authorization = new Headers(init.headers).get('Authorization') ?? '';
    const access = /^Bearer (.+)$/.exec(authorization)?.[1];
    const id = access === undefined ? undefined : accessOwner.get(access);
    const grant = id === undefined ? undefined : grants.get(id);
    if (grant === undefined || id === undefined || grant.revoked) return undefined;
    const account = accounts[grant.email];
    return account === undefined ? undefined : { account, id, grant };
  }

  /** @param {Account} account */
  function me(account) {
    return {
      user: {
        id: account.id,
        email: account.email,
        name: account.name,
        locale: account.locale,
        has_password: account.password !== undefined,
        pending_email: account.pending ?? null,
      },
      organization: {
        id: 'org_1',
        slug: 'acme',
        name: settings.organisationName ?? 'Acme Logistics',
      },
      roles: ['app_user'],
      permissions: [],
      scopes: account.scopes,
      token: { expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString() },
    };
  }

  /** The refusal that was asked for, once. */
  function refused() {
    const wanted = refusal;
    refusal = undefined;
    switch (wanted) {
      case 'limited':
        return json({ error: 'rate_limited', message: 'Too many requests.' }, 429, {
          // Long enough for a test on a slow machine to see the wait running and press Save while it does
          'Retry-After': '8',
        });
      case 'logged-in-as':
        return json(
          {
            error: 'not_while_logged_in_as',
            message: 'Not possible while you are logged in as Mira Member.',
          },
          403,
        );
      case 'account-blocked':
        return json(
          {
            error: 'account_blocked',
            message: 'Your account is blocked.',
            contact: { kind: 'organiseyou', email: SUPPORT_EMAIL },
          },
          403,
        );
      case 'organization-blocked':
        return json(
          {
            error: 'organization_blocked',
            message: 'This organisation is blocked.',
            contact: { kind: 'organiseyou', email: SUPPORT_EMAIL },
          },
          403,
        );
      case 'failing':
        return json({ error: 'server_error', message: 'Server Error: SQLSTATE[HY000]' }, 500);
      case 'offline':
        // A browser sends a request once more when the connection drops before an answer, so the next request is
        // dropped too: the person sees the network fail, not a save that went through at the second try
        refusal = 'offline-again';
        throw new TypeError('Failed to fetch');
      case 'offline-again':
        throw new TypeError('Failed to fetch');
      default:
        return undefined;
    }
  }

  /** @type {FetchLike} */
  async function fetchLike(input, init) {
    const url = new URL(input);
    const path = url.pathname.replace(/^\/api\/acme/, '');
    const method = init.method ?? 'GET';
    const raw = init.body instanceof URLSearchParams ? init.body.toString() : init.body;
    const body = readBody(typeof raw === 'string' ? raw : undefined);
    calls.push({
      method,
      path,
      body: path.startsWith('/rest/me')
        ? { ...body, current_password: undefined, password: undefined }
        : undefined,
    });
    if (slowMs > 0 && path.startsWith('/rest/'))
      await new Promise((resolve) => setTimeout(resolve, slowMs));

    if (path === '/auth/options' && method === 'GET') {
      const resetUrl = url.searchParams.get('reset_url');
      return json({
        organisation_name: settings.organisationName ?? 'Acme Logistics',
        registration_open: false,
        password_login: true,
        password_reset: resetUrl !== null && allowed(resetUrl),
        languages: LANGUAGES,
      });
    }
    if (path === '/auth/token' && method === 'POST') {
      if (body['grant_type'] === 'refresh_token') {
        const grant = usable(body['refresh_token'] ?? '');
        if (grant === undefined) return invalidCredentials();
        return json(pair(grant.email, body['refresh_token']));
      }
      const account = accounts[body['identifier'] ?? ''];
      if (
        account === undefined ||
        account.password === undefined ||
        body['password'] !== account.password
      ) {
        return invalidCredentials();
      }
      return json(pair(account.email));
    }
    if (path === '/auth/revoke' && method === 'POST') {
      const id = owner.get(body['token'] ?? '');
      const grant = id === undefined ? undefined : grants.get(id);
      if (grant !== undefined) grant.revoked = true;
      return json({});
    }

    // Everything else is the person's own
    const who = session(init);
    if (who === undefined) {
      return json(
        {
          error: 'unauthenticated',
          message: 'Authentication is required: send a valid credential.',
        },
        401,
      );
    }
    const { account, id } = who;
    const writes = method !== 'GET';

    if (path === '/rest/me' && method === 'GET') return json(me(account));
    if (path.startsWith('/rest/me')) {
      if (writes) {
        const refusedNow = refused();
        if (refusedNow !== undefined) return refusedNow;
        if (!account.scopes.includes('rest:write')) {
          return json({ error: 'forbidden', message: 'The token may not write.' }, 403);
        }
      }
    }

    if (path === '/rest/me' && method === 'PATCH') {
      const { name, locale } = body;
      if (name === undefined && locale === undefined)
        return invalid('body', 'Send at least one field.');
      if (
        name !== undefined &&
        (typeof name !== 'string' || name.trim() === '' || name.length > 255)
      ) {
        return invalid('name', 'The name field is required.');
      }
      if (locale !== undefined && !LANGUAGES.includes(locale)) {
        return invalid('locale', 'The selected locale is invalid.');
      }
      if (name !== undefined) account.name = name;
      if (locale !== undefined) account.locale = locale;
      return json({
        user: { id: account.id, name: account.name, email: account.email, locale: account.locale },
      });
    }
    if (path === '/rest/me/password' && method === 'POST') {
      if (account.password === undefined) {
        return json(
          {
            error: 'no_password',
            message: 'This account has no password yet. Set one with "Forgot password" first.',
          },
          409,
        );
      }
      if (body['current_password'] !== account.password) {
        return invalid('current_password', 'The current password is not correct.');
      }
      const next = body['password'] ?? '';
      if (next.length < 8 || next === account.password) {
        return invalid('password', 'The password field must be at least 8 characters.');
      }
      account.password = next;
      // Every other session of the person ends; the one that asked keeps working
      for (const [grantId, grant] of grants)
        if (grant.email === account.email && grantId !== id) grant.revoked = true;
      return json({ status: 'password_changed' });
    }
    if (path === '/rest/me/email' && method === 'POST') {
      if (account.password === undefined) {
        return json({ error: 'no_password', message: 'This account has no password yet.' }, 409);
      }
      if (body['current_password'] !== account.password) {
        return invalid('current_password', 'The current password is not correct.');
      }
      const email = (body['email'] ?? '').toLowerCase();
      if (!email.includes('@') || email === account.email)
        return invalid('email', 'The email field must be a valid email address.');
      const redirect = body['redirect_url'];
      if (redirect !== undefined && !allowed(redirect)) {
        return json({ error: 'invalid_redirect', message: 'This address is not allowed.' }, 400);
      }
      // An address that another account has is answered, and kept, exactly like a free one
      account.pending = { email, expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString() };
      return json({ status: 'email_change_sent' }, 202);
    }
    if (path === '/rest/me/email' && method === 'DELETE') {
      account.pending = undefined;
      return json({ status: 'email_change_cancelled' });
    }
    return json({ error: 'not_found', message: 'Not found.' }, 404);
  }

  return {
    fetch: fetchLike,
    /** The password of the demo person. */
    get password() {
      return demo?.password ?? '';
    },
    email: DEMO.email,
    /** The next write is refused, once. */
    refuseNext(/** @type {Refusal} */ what) {
      refusal = what;
    },
    /** Every call of `/rest/me` takes this many milliseconds. */
    setSlow(/** @type {number} */ ms) {
      slowMs = ms;
    },
    /** The person opened the link in the mail to the new address: the address changes. */
    confirmPending() {
      if (demo?.pending !== undefined) {
        delete accounts[demo.email];
        moveGrants(demo.email, demo.pending.email);
        demo.email = demo.pending.email;
        accounts[demo.email] = demo;
        demo.pending = undefined;
      }
    },
    /** The link ran out, or the change was cancelled from the old address. */
    dropPending() {
      if (demo !== undefined) demo.pending = undefined;
    },
    /** The token may read and not write. */
    setScopes(/** @type {string[]} */ scopes) {
      if (demo !== undefined) demo.scopes = scopes;
    },
    /** The account signed up with Google or Microsoft: no password. */
    setHasPassword(/** @type {boolean} */ has) {
      if (demo === undefined) return;
      if (has && demo.password === undefined) demo.password = randomBytes(9).toString('base64url');
      if (!has) demo.password = undefined;
    },
    /** What the server has for the demo person, for a test to read. */
    state() {
      return demo === undefined
        ? undefined
        : {
            name: demo.name,
            email: demo.email,
            locale: demo.locale,
            pending: demo.pending ?? null,
          };
    },
    /** Back to where a test starts; the password stays (a sign-in in the browser may hold it). */
    reset() {
      refusal = undefined;
      slowMs = 0;
      calls = [];
      if (demo !== undefined) {
        delete accounts[demo.email];
        moveGrants(demo.email, DEMO.email);
        demo.email = DEMO.email;
        accounts[DEMO.email] = demo;
        demo.name = DEMO.name;
        demo.locale = null;
        demo.pending = undefined;
        demo.scopes = ['rest:read', 'rest:write'];
      }
    },
    get calls() {
      return calls;
    },
  };
}
