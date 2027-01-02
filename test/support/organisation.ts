import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const BASE_URL = 'https://api.example.test/api/acme';
/** The page that OrganiseYou's confirm page may send the person on to: the one the organisation lists in Settings. */
export const CONFIRMED_URL = 'https://app.example.test/account';

interface Interaction {
  id: string;
  request: { method: string; path: string; query: Record<string, string>; body?: unknown };
  response: { status: number; headers: Record<string, string>; body?: unknown; bodyText?: string };
}

// Vitest runs from the root of the repository
const folder = join(process.cwd(), 'test', 'interactions');
const recorded: Interaction[] = readdirSync(folder)
  .filter((name) => name.endsWith('.json') && name !== 'source.json')
  .map((name) => JSON.parse(readFileSync(join(folder, name), 'utf8')) as Interaction);

/** The recorded interaction of an id (conformance set 11). */
export function interaction(id: string): Interaction {
  const found = recorded.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`No recorded interaction "${id}".`);
  return found;
}

/** The person of the recorded profile interactions. */
export const EVE = { id: 'usr_3', name: 'Eve Example', email: 'eve@example.test' };
/** Their password, as the recordings have it. */
export const PASSWORD = 'exchange-password-1';
export const NEW_PASSWORD = 'exchange-new-password-1';

export interface Call {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
  authorization: string | undefined;
}

export interface Answer {
  status: number;
  body?: unknown;
  bodyText?: string;
  headers?: Record<string, string>;
}

type Handler = (call: Call) => Answer | Promise<Answer> | undefined;

function respond(answer: Answer): Response {
  const headers = new Headers(answer.headers ?? {});
  if (answer.bodyText !== undefined) {
    return new Response(answer.bodyText, { status: answer.status, headers });
  }
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return new Response(answer.body === undefined ? null : JSON.stringify(answer.body), {
    status: answer.status,
    headers,
  });
}

/** An answer of a recording, as the fake sends it. */
export function recordedAnswer(id: string): Answer {
  const { status, headers, body } = interaction(id).response;
  return { status, headers, body };
}

const LANGUAGES = ['en', 'nl', 'de', 'fr', 'es', 'it', 'pt'];

function validation(field: string, message: string): Answer {
  return {
    status: 422,
    headers: { 'Cache-Control': 'no-store, private' },
    body: { error: 'validation_failed', message, errors: { [field]: [message] } },
  };
}

export interface AccountState {
  name: string;
  email: string;
  locale: string | null;
  hasPassword: boolean;
  password: string;
  pending: { email: string; expires_at: string } | undefined;
  scopes: string[];
  organisationName: string;
}

/** The address a page may land on after the link of an email change; the same list as a reset link has. */
const LISTED = [CONFIRMED_URL];

/**
 * One organisation's answers for the SDK's own `fetch` option. The profile calls behave as the server does (a wrong
 * current password is a 422, a password change ends the person's other sessions and keeps the one that made it), and
 * their answers are the recorded ones of conformance set 11. What a test wants refused differently it says with
 * `answer()`. Nothing opens a socket.
 */
export class Organisation {
  readonly calls: Call[] = [];
  readonly state: AccountState;
  readonly #handlers: { key: string; handler: Handler; once: boolean }[] = [];
  /** Access token → refresh token of the grant, for the sessions that are open. */
  readonly #grants = new Map<string, string>();
  readonly #endedRefresh = new Set<string>();
  #counter = 0;

  constructor(overrides: Partial<AccountState> = {}) {
    this.state = {
      name: EVE.name,
      email: EVE.email,
      locale: null,
      hasPassword: true,
      password: PASSWORD,
      pending: undefined,
      scopes: ['rest:read', 'rest:write'],
      organisationName: 'Acme',
      ...overrides,
    };
  }

  /** Answers a route (`PATCH /rest/me`) with `answer`, from now on, before the built-in answers. */
  answer(route: string, answer: Answer | Handler): this {
    this.#handlers.unshift({
      key: route,
      handler: typeof answer === 'function' ? answer : () => answer,
      once: false,
    });
    return this;
  }

  /** The next call of a route only. */
  answerOnce(route: string, answer: Answer | Handler): this {
    this.#handlers.unshift({
      key: route,
      handler: typeof answer === 'function' ? answer : () => answer,
      once: true,
    });
    return this;
  }

  /** The calls of a route, such as `PATCH /rest/me`. */
  callsTo(route: string): Call[] {
    return this.calls.filter((call) => `${call.method} ${call.path}` === route);
  }

  /** A password change somewhere else, as the server does it: every other session of the person ends. */
  endOtherSessions(except?: string): void {
    for (const [access, refresh] of this.#grants) {
      if (access === except) continue;
      this.#endedRefresh.add(refresh);
      this.#grants.delete(access);
    }
  }

  readonly fetch = async (input: string, init: RequestInit): Promise<Response> => {
    const url = new URL(input);
    const path = url.pathname.replace(/^\/api\/acme/, '');
    const method = init.method ?? 'GET';
    const authorization = new Headers(init.headers).get('Authorization') ?? undefined;
    const call: Call = {
      method,
      path,
      query: Object.fromEntries(url.searchParams),
      body: readBody(init.body),
      authorization,
    };
    this.calls.push(call);

    for (const [index, entry] of this.#handlers.entries()) {
      if (entry.key !== `${method} ${path}`) continue;
      // A handler for one call is used up when it is called, also when it throws (a network failure)
      if (entry.once) this.#handlers.splice(index, 1);
      const answer = await entry.handler(call);
      if (answer === undefined) continue;
      return respond(answer);
    }
    return respond(this.#builtIn(call));
  };

  #token(call: Call): string | undefined {
    const match = /^Bearer (.+)$/.exec(call.authorization ?? '');
    return match?.[1];
  }

  #builtIn(call: Call): Answer {
    const route = `${call.method} ${call.path}`;
    const body = (call.body ?? {}) as Record<string, unknown>;

    switch (route) {
      case 'GET /auth/options':
        return recordedAnswer('options-ok');
      case 'POST /auth/revoke':
        return recordedAnswer('revoke-ok');
      case 'POST /auth/token':
        return this.#signIn(body);
      default:
        break;
    }

    // Everything below needs a session that is still open
    const access = this.#token(call);
    if (access === undefined || !this.#grants.has(access))
      return recordedAnswer('me-session-ended');

    switch (route) {
      case 'GET /rest/me':
        return this.#me();
      case 'PATCH /rest/me':
        return this.#update(body);
      case 'POST /rest/me/password':
        return this.#password(body, access);
      case 'POST /rest/me/email':
        return this.#requestEmail(body);
      case 'DELETE /rest/me/email':
        this.state.pending = undefined;
        return recordedAnswer('profile-email-cancel-ok');
      default:
        return { status: 404, body: { error: 'not_found', message: 'Not found.' } };
    }
  }

  #signIn(body: Record<string, unknown>): Answer {
    const signedIn = recordedAnswer('login-ok');
    if (body['grant_type'] === 'refresh_token') {
      const refresh = text(body['refresh_token']);
      const open = [...this.#grants.values()].includes(refresh);
      if (!open || this.#endedRefresh.has(refresh)) return recordedAnswer('refresh-session-ended');
      // A refresh gives a new pair of the same grant
      for (const [access, held] of this.#grants) if (held === refresh) this.#grants.delete(access);
      return this.#pair(signedIn);
    }
    return this.#pair(signedIn);
  }

  #pair(template: Answer): Answer {
    this.#counter += 1;
    const access = `oyo_test_a${String(this.#counter)}`;
    const refresh = `oyr_test_r${String(this.#counter)}`;
    this.#grants.set(access, refresh);
    const session = template.body as Record<string, unknown>;
    return {
      ...template,
      body: {
        ...session,
        access_token: access,
        refresh_token: refresh,
        scope: this.state.scopes.join(' '),
        user: { id: EVE.id, name: this.state.name, email: this.state.email },
      },
    };
  }

  #me(): Answer {
    const template = recordedAnswer('me-profile');
    const me = template.body as Record<string, unknown>;
    const organization = me['organization'] as Record<string, unknown>;
    return {
      ...template,
      body: {
        ...me,
        user: {
          id: EVE.id,
          email: this.state.email,
          name: this.state.name,
          locale: this.state.locale,
          has_password: this.state.hasPassword,
          pending_email: this.state.pending ?? null,
        },
        organization: { ...organization, name: this.state.organisationName },
        scopes: this.state.scopes,
      },
    };
  }

  #update(body: Record<string, unknown>): Answer {
    if (Object.keys(body).length === 0) return validation('body', 'Send at least one field.');
    const name = body['name'];
    const locale = body['locale'];
    const errors: Record<string, string[]> = {};
    if (
      name !== undefined &&
      (typeof name !== 'string' || name.trim() === '' || name.length > 255)
    ) {
      errors['name'] = ['The name field is required.'];
    }
    if (locale !== undefined && (typeof locale !== 'string' || !LANGUAGES.includes(locale))) {
      errors['locale'] = ['The selected locale is invalid.'];
    }
    if (Object.keys(errors).length > 0) {
      return {
        status: 422,
        headers: { 'Cache-Control': 'no-store, private' },
        body: { error: 'validation_failed', message: Object.values(errors)[0]?.[0], errors },
      };
    }
    if (typeof name === 'string') this.state.name = name;
    if (typeof locale === 'string') this.state.locale = locale;
    const template = recordedAnswer('profile-update-ok');
    return {
      ...template,
      body: {
        user: {
          id: EVE.id,
          name: this.state.name,
          email: this.state.email,
          locale: this.state.locale,
        },
      },
    };
  }

  #password(body: Record<string, unknown>, access: string): Answer {
    if (!this.state.hasPassword) return recordedAnswer('profile-no-password');
    if (body['current_password'] !== this.state.password) {
      return recordedAnswer('profile-password-wrong');
    }
    const next = text(body['password']);
    if (next.length < 8 || next === this.state.password) {
      return validation('password', 'The password field must be at least 8 characters.');
    }
    this.state.password = next;
    this.endOtherSessions(access);
    return recordedAnswer('profile-password-ok');
  }

  #requestEmail(body: Record<string, unknown>): Answer {
    if (!this.state.hasPassword) return recordedAnswer('profile-no-password');
    if (body['current_password'] !== this.state.password) {
      return validation('current_password', 'The current password is not correct.');
    }
    const email = text(body['email']);
    if (!email.includes('@') || email.toLowerCase() === this.state.email) {
      return recordedAnswer('profile-email-invalid');
    }
    const redirect = body['redirect_url'];
    if (typeof redirect === 'string' && !LISTED.includes(redirect)) {
      return {
        status: 400,
        body: { error: 'invalid_redirect', message: 'This address is not allowed.' },
      };
    }
    // An address that another account has is answered, and kept, exactly like a free one
    this.state.pending = {
      email: email.toLowerCase(),
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    };
    return recordedAnswer('profile-email-ok');
  }
}

/** A value of a request body as text: what is not text is empty. */
function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readBody(body: RequestInit['body']): unknown {
  if (typeof body === 'string' && body !== '') {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
  if (body instanceof URLSearchParams) return Object.fromEntries(body);
  return undefined;
}
