import { OrganiseYouError } from '@organiseyou/sdk';
import { formatText } from '@organiseyou/ui/core';
import { describe, expect, it } from 'vitest';
import {
  emailProblem,
  nameProblem,
  newPasswordProblem,
  toProfileErrors,
  waitText,
  type ProfileAction,
} from '../src/hooks/index.js';
import { isSignedOutError } from '../src/hooks/errors.js';
import { en } from '../src/hooks/locales/en.js';

// The one place that turns what the SDK threw into a ProfileError: by status, code, reason, contact and fieldErrors, never
// by the words of the server.

const t = (key: string, params?: Record<string, string | number>): string =>
  formatText((en as Record<string, string>)[key] ?? key, params);

function http(
  status: number,
  code: string | undefined,
  extra: Record<string, unknown> = {},
): OrganiseYouError {
  return new OrganiseYouError({
    kind: 'http',
    message: 'SERVER-SAYS-English.',
    status,
    ...(code === undefined ? {} : { code }),
    ...extra,
  });
}

function codes(error: unknown, action: ProfileAction = 'details'): string[] {
  return toProfileErrors(error, { t, action }).map((entry) => entry.code);
}

describe('toProfileErrors', () => {
  it('reads a 422 per field, by what was being saved', () => {
    const fields = (...names: string[]) =>
      http(422, 'validation_failed', {
        fieldErrors: Object.fromEntries(names.map((name) => [name, ['x']])),
      });
    expect(codes(fields('name', 'locale'), 'details')).toEqual(['name_refused', 'locale_refused']);
    expect(codes(fields('email', 'current_password'), 'email')).toEqual([
      'email_refused',
      'current_password_wrong',
    ]);
    expect(codes(fields('current_password', 'password'), 'password')).toEqual([
      'current_password_wrong',
      'password_refused',
    ]);
    const [first] = toProfileErrors(fields('current_password'), { t, action: 'password' });
    expect(first).toMatchObject({
      field: 'currentPassword',
      text: 'This is not your current password.',
    });
  });

  it("gives the server error for a 422 it has no field for, and never the server's words", () => {
    expect(codes(http(422, 'validation_failed', { fieldErrors: { body: ['x'] } }))).toEqual([
      'server',
    ]);
    for (const entry of toProfileErrors(
      http(422, 'validation_failed', { fieldErrors: { name: ['x'] } }),
      { t, action: 'details' },
    )) {
      expect(entry.text).not.toContain('SERVER-SAYS');
      expect(entry.detail).toBe('SERVER-SAYS-English.');
    }
  });

  it.each([
    [409, 'no_password', 'no_password'],
    [400, 'invalid_redirect', 'invalid_redirect'],
    [400, 'invalid_request', 'setup'],
    [403, 'user_token_required', 'setup'],
    [403, 'not_while_logged_in_as', 'logged_in_as'],
    [403, 'account_blocked', 'account_blocked'],
    [403, 'organization_blocked', 'organization_blocked'],
    [403, 'forbidden', 'read_only'],
    [403, undefined, 'read_only'],
    [404, 'not_found', 'setup'],
    [429, 'rate_limited', 'rate_limited'],
    [500, 'server_error', 'server'],
    [503, undefined, 'server'],
    [418, 'teapot', 'server'],
    [401, 'unauthenticated', 'server'],
  ])('maps %s %s to %s', (status, code, expected) => {
    expect(codes(http(status, code))).toEqual([expected]);
  });

  it('reads an organisation that is blocked from its reason too', () => {
    expect(codes(http(403, undefined, { reason: 'organization_blocked' }))).toEqual([
      'organization_blocked',
    ]);
  });

  it('says network for a network failure and a timeout, and the unknown outcome for a password', () => {
    for (const kind of ['network', 'timeout']) {
      const error = new OrganiseYouError({ kind, message: 'x' } as ConstructorParameters<
        typeof OrganiseYouError
      >[0]);
      expect(codes(error, 'details')).toEqual(['network']);
      expect(codes(error, 'email')).toEqual(['network']);
      expect(codes(error, 'password')).toEqual(['password_unknown']);
    }
  });

  it('says setup for a token store that failed, server for an answer that is not JSON, and server for a stray error', () => {
    expect(codes(new OrganiseYouError({ kind: 'storage', message: 'x' }))).toEqual(['setup']);
    expect(codes(new OrganiseYouError({ kind: 'decoding', message: 'x', status: 502 }))).toEqual([
      'server',
    ]);
    expect(codes(new TypeError('boom'))).toEqual(['server']);
    expect(codes('a string')).toEqual(['server']);
  });

  it('knows a session that is over, which the gate answers and the card does not', () => {
    expect(isSignedOutError(new OrganiseYouError({ kind: 'signedOut', message: 'x' }))).toBe(true);
    expect(isSignedOutError(http(500, undefined))).toBe(false);
    expect(isSignedOutError(null)).toBe(false);
  });

  it('carries the wait, and the contact of a block, in the sentence', () => {
    const [limited] = toProfileErrors(http(429, 'rate_limited', { retryAfterSeconds: 240 }), {
      t,
      action: 'email',
    });
    expect(limited).toMatchObject({
      code: 'rate_limited',
      retryAfterSeconds: 240,
      text: 'Too many attempts. Try again in 4 minutes.',
    });
    const [blocked] = toProfileErrors(
      http(403, 'account_blocked', {
        contact: { kind: 'organiseyou', email: 'support@example.test' },
      }),
      { t, action: 'details' },
    );
    expect(blocked?.text).toBe(
      "Your account is blocked, so it can't be changed. Contact OrganiseYou support at support@example.test.",
    );
    const [named] = toProfileErrors(
      http(403, undefined, {
        code: 'organization_blocked',
        contact: { kind: 'partner', name: 'Acme Partners' },
      }),
      { t, action: 'details' },
    );
    expect(named?.text).toBe(
      'This organisation is blocked, so nothing can be changed here. Contact Acme Partners.',
    );
    const [nameless] = toProfileErrors(http(403, 'not_while_logged_in_as'), {
      t,
      action: 'details',
      name: 'Eve Example',
    });
    expect(nameless?.text).toBe('Not possible while you are logged in as Eve Example.');
  });

  it('drops a contact of another shape', () => {
    const [blocked] = toProfileErrors(
      http(403, 'account_blocked', { contact: { kind: 'other' } }),
      { t, action: 'details' },
    );
    expect(blocked?.contact).toBeUndefined();
    expect(blocked?.text).toContain('OrganiseYou support.');
  });
});

describe('waitText', () => {
  it('says minutes (rounded up) from 60 seconds and seconds below', () => {
    expect(waitText(t, 240)).toBe('4 minutes');
    expect(waitText(t, 61)).toBe('2 minutes');
    expect(waitText(t, 60)).toBe('1 minute');
    expect(waitText(t, 42)).toBe('42 seconds');
    expect(waitText(t, 1)).toBe('1 second');
    expect(waitText(t, 0.2)).toBe('1 second');
  });
});

describe('the local checks', () => {
  it('name', () => {
    expect(nameProblem('')).toBe('name_required');
    expect(nameProblem('   ')).toBe('name_required');
    expect(nameProblem('a'.repeat(255))).toBeUndefined();
    expect(nameProblem('a'.repeat(256))).toBe('name_too_long');
    expect(nameProblem(' Eve ')).toBeUndefined();
  });

  it('email address', () => {
    const now = 'eve@example.test';
    expect(emailProblem('', now)).toBe('email_required');
    expect(emailProblem('eve-at-example', now)).toBe('email_invalid');
    expect(emailProblem(`${'a'.repeat(243)}@example.test`, now)).toBe('email_too_long');
    expect(emailProblem(' EVE@example.TEST ', now)).toBe('email_same');
    expect(emailProblem('eve.new@example.test', now)).toBeUndefined();
  });

  it('new password', () => {
    expect(newPasswordProblem('', 'x')).toBe('new_password_required');
    expect(newPasswordProblem('short', 'x')).toBe('password_too_short');
    expect(newPasswordProblem('longenough', 'longenough')).toBe('password_same');
    expect(newPasswordProblem('longenough', 'other')).toBeUndefined();
    // Characters, not bytes
    expect(newPasswordProblem('😀😀😀😀😀😀😀😀', 'x')).toBeUndefined();
    expect(newPasswordProblem('😀😀😀😀😀😀😀', 'x')).toBe('password_too_short');
  });
});
