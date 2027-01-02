import type { TextApi } from '@organiseyou/ui/core';
import { developerWarning } from './dev.js';

/**
 * Every refusal the profile can show. A code the server sends and the package does not know maps to `server`, so an
 * old package keeps working against a new server.
 */
export type ProfileErrorCode =
  | 'name_required'
  | 'name_too_long'
  | 'name_refused'
  | 'locale_refused'
  | 'email_required'
  | 'email_invalid'
  | 'email_too_long'
  | 'email_same'
  | 'email_refused'
  | 'current_password_required'
  | 'current_password_wrong'
  | 'new_password_required'
  | 'password_too_short'
  | 'password_same'
  | 'password_refused'
  | 'password_unknown'
  | 'no_password'
  | 'invalid_redirect'
  | 'logged_in_as'
  | 'rate_limited'
  | 'account_blocked'
  | 'organization_blocked'
  | 'read_only'
  | 'setup'
  | 'network'
  | 'server';

/** The field of a problem that belongs to one field. */
export type ProfileField = 'name' | 'locale' | 'email' | 'currentPassword' | 'newPassword';

/** Whom to ask when an organisation or an account is blocked, as the server says it (the SDK's `Contact`). */
export type ProfileContact =
  { kind: 'organiseyou'; email?: string } | { kind: 'partner'; name: string };

/** The one error shape of the profile. */
export interface ProfileError {
  code: ProfileErrorCode;
  /** The translated sentence, with its placeholders filled. */
  text: string;
  /** The field of a problem with one field; absent for a problem of the whole section (the message box). */
  field?: ProfileField;
  /** For `rate_limited`: how long to wait. */
  retryAfterSeconds?: number;
  /** The server's English message, for the console. Never shown to the person. */
  detail?: string;
  contact?: ProfileContact;
}

/** What the profile was doing when the error came, which decides what a `422` means. */
export type ProfileAction = 'load' | 'details' | 'password' | 'email' | 'cancel';

export interface ProfileErrorContext {
  t: TextApi['t'];
  action: ProfileAction;
  /** The person's name: the words of a "log in as" refusal name them. */
  name?: string | undefined;
}

const FIELD_OF: Partial<Record<ProfileErrorCode, ProfileField>> = {
  name_required: 'name',
  name_too_long: 'name',
  name_refused: 'name',
  locale_refused: 'locale',
  email_required: 'email',
  email_invalid: 'email',
  email_too_long: 'email',
  email_same: 'email',
  email_refused: 'email',
  current_password_required: 'currentPassword',
  current_password_wrong: 'currentPassword',
  new_password_required: 'newPassword',
  password_too_short: 'newPassword',
  password_same: 'newPassword',
  password_refused: 'newPassword',
};

/** The refusals that concern the whole account, not one section: the card shows them and every section goes read-only. */
export const LOCKING_CODES = [
  'logged_in_as',
  'account_blocked',
  'organization_blocked',
  'read_only',
] as const;

export type LockingCode = (typeof LOCKING_CODES)[number];

export function isLockingCode(code: ProfileErrorCode): code is LockingCode {
  return (LOCKING_CODES as readonly string[]).includes(code);
}

/** "4 minutes" from 240 seconds, "42 seconds" from 42: minutes (rounded up) from 60 seconds, seconds below. */
export function waitText(t: TextApi['t'], seconds: number): string {
  if (seconds >= 60) return t('profile.time.minutes', { count: Math.ceil(seconds / 60) });
  return t('profile.time.seconds', { count: Math.max(1, Math.ceil(seconds)) });
}

function contactName(t: TextApi['t'], contact: ProfileContact | undefined): string | undefined {
  if (contact === undefined) return undefined;
  if (contact.kind === 'partner') return contact.name;
  return contact.email === undefined
    ? t('profile.contact.organiseyou_no_email')
    : t('profile.contact.organiseyou', { support: contact.email });
}

interface Extra {
  retryAfterSeconds?: number | undefined;
  contact?: ProfileContact | undefined;
  detail?: string | undefined;
}

/** The sentence for a code, in the language in use. */
function sentence(code: ProfileErrorCode, { t, name }: ProfileErrorContext, extra: Extra): string {
  switch (code) {
    case 'rate_limited':
      // The server always sends Retry-After; a minute is the safe answer when it does not
      return t('profile.errors.rate_limited', { time: waitText(t, extra.retryAfterSeconds ?? 60) });
    case 'logged_in_as':
      return t('profile.errors.logged_in_as', { name: name ?? '' });
    case 'account_blocked': {
      const contact = extra.contact;
      return contact?.kind === 'organiseyou' && contact.email !== undefined
        ? t('profile.errors.account_blocked', { support: contactName(t, contact) ?? '' })
        : t('profile.errors.account_blocked_no_contact');
    }
    case 'organization_blocked': {
      const contact = contactName(t, extra.contact);
      return contact === undefined
        ? t('profile.errors.organization_blocked_no_contact')
        : t('profile.errors.organization_blocked', { contact });
    }
    case 'read_only':
      return t('profile.card.read_only_scope');
    case 'no_password':
      return t('profile.no_password.text');
    default:
      return t(`profile.errors.${code}`);
  }
}

/** Builds a `ProfileError` of a code, with its sentence. */
export function profileError(
  code: ProfileErrorCode,
  context: ProfileErrorContext,
  extra: Extra = {},
): ProfileError {
  const field = FIELD_OF[code];
  return {
    code,
    text: sentence(code, context, extra),
    ...(code === 'rate_limited' && extra.retryAfterSeconds !== undefined
      ? { retryAfterSeconds: extra.retryAfterSeconds }
      : {}),
    ...(field === undefined ? {} : { field }),
    ...(extra.detail === undefined || extra.detail === '' ? {} : { detail: extra.detail }),
    ...(extra.contact === undefined ? {} : { contact: extra.contact }),
  };
}

/** What is read from the SDK's errors. They are read by their shape, so two copies of the SDK still match. */
interface Seen {
  kind?: string;
  status?: number;
  code?: string;
  reason?: string;
  contact?: ProfileContact;
  retryAfterSeconds?: number;
  fieldErrors: Record<string, unknown>;
  message: string;
}

function asContact(value: unknown): ProfileContact | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { kind, email, name } = value as Record<string, unknown>;
  if (kind === 'organiseyou') {
    return typeof email === 'string' && email !== '' ? { kind, email } : { kind };
  }
  if (kind === 'partner' && typeof name === 'string' && name !== '') return { kind, name };
  return undefined;
}

function seen(error: unknown): Seen | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const e = error as Record<string, unknown>;
  if (e['name'] !== 'OrganiseYouError') return undefined;
  const contact = asContact(e['contact']);
  const fields = e['fieldErrors'];
  return {
    ...(typeof e['kind'] === 'string' ? { kind: e['kind'] } : {}),
    ...(typeof e['status'] === 'number' ? { status: e['status'] } : {}),
    ...(typeof e['code'] === 'string' ? { code: e['code'] } : {}),
    ...(typeof e['reason'] === 'string' ? { reason: e['reason'] } : {}),
    ...(contact === undefined ? {} : { contact }),
    ...(typeof e['retryAfterSeconds'] === 'number'
      ? { retryAfterSeconds: e['retryAfterSeconds'] }
      : {}),
    fieldErrors:
      typeof fields === 'object' && fields !== null ? (fields as Record<string, unknown>) : {},
    message: typeof e['message'] === 'string' ? e['message'] : '',
  };
}

/** The session is over: the SDK has said so through its state, and the gate (or `useProfile()`) reacts to that. */
export function isSignedOutError(error: unknown): boolean {
  return seen(error)?.kind === 'signedOut';
}

/** Whether a SDK error is the refusal of a blocked organisation (by its shape, as the SDK's `isOrganizationBlocked`). */
function isOrganizationBlocked(error: Seen): boolean {
  return (
    error.kind === 'http' &&
    error.status === 403 &&
    (error.code === 'organization_blocked' || error.reason === 'organization_blocked')
  );
}

/** What the server's `422` means per field, by what the profile was doing. One code per field it names. */
function validationCodes(action: ProfileAction, fields: string[]): ProfileErrorCode[] {
  const has = (name: string): boolean => fields.includes(name);
  const codes: ProfileErrorCode[] = [];
  switch (action) {
    case 'details':
      if (has('name')) codes.push('name_refused');
      if (has('locale')) codes.push('locale_refused');
      break;
    case 'email':
      if (has('email')) codes.push('email_refused');
      if (has('current_password')) codes.push('current_password_wrong');
      break;
    case 'password':
      if (has('current_password')) codes.push('current_password_wrong');
      if (has('password')) codes.push('password_refused');
      break;
    default:
      break;
  }
  return codes;
}

/**
 * The one place that turns what the SDK threw into `ProfileError`s (more than one for a `422` that names more than one
 * field). It reads `kind`, `status`, `code`, `reason`, `contact` and `fieldErrors`, never the text of a message: that
 * is English, and goes to the console.
 */
export function toProfileErrors(error: unknown, context: ProfileErrorContext): ProfileError[] {
  const e = seen(error);
  if (e === undefined) {
    // Not from the SDK: a bug in the integration
    const detail = error instanceof Error ? error.message : undefined;
    return [profileError('server', context, { detail })];
  }
  const detail = e.message;
  const one = (code: ProfileErrorCode, extra: Extra = {}): ProfileError[] => [
    profileError(code, context, { detail, ...extra }),
  ];

  if (e.kind === 'network' || e.kind === 'timeout') {
    // A password change is the one call where "try again" can meet a changed state
    return one(context.action === 'password' ? 'password_unknown' : 'network');
  }
  if (e.kind === 'storage') return one('setup');
  if (e.kind !== 'http') return one('server');

  if (e.status === 429) return one('rate_limited', { retryAfterSeconds: e.retryAfterSeconds });
  if (e.status === 404) return one('setup');
  if (e.status !== undefined && e.status >= 500) return one('server');

  if (e.status === 403) {
    if (isOrganizationBlocked(e)) return one('organization_blocked', { contact: e.contact });
    switch (e.code) {
      case 'not_while_logged_in_as':
        return one('logged_in_as');
      case 'account_blocked':
        return one('account_blocked', { contact: e.contact });
      case 'user_token_required':
        return one('setup');
      default:
        return one('read_only');
    }
  }
  if (e.status === 409 && e.code === 'no_password') return one('no_password');

  switch (e.code) {
    case 'invalid_redirect':
      return one('invalid_redirect');
    case 'invalid_request':
      return one('setup');
    case 'validation_failed': {
      const codes = validationCodes(context.action, Object.keys(e.fieldErrors));
      return codes.length === 0
        ? one('server')
        : codes.map((code) => profileError(code, context, { detail }));
    }
    default:
      return one('server');
  }
}

/** Tells the developer, in the console, what a refusal means for their setup. The person never sees this. */
export function explainToDeveloper(errors: readonly ProfileError[], address?: string): void {
  for (const error of errors) {
    switch (error.code) {
      case 'setup':
        developerWarning(
          `The account cannot be changed from this site. A user token is needed (a person signed in with a password or through OrganiseYou), not an API key or a machine client.${error.detail === undefined ? '' : ` The server said: ${error.detail}`}`,
        );
        break;
      case 'read_only':
        developerWarning(
          `The token may not change the account. Give the client app the scope rest:write.${error.detail === undefined ? '' : ` The server said: ${error.detail}`}`,
        );
        break;
      case 'invalid_redirect':
        developerWarning(
          `Changing the email address was refused for ${address ?? 'this page'}. List this address in Settings > Organisation > Organisation profile > Apps and API access, or register a client app for this website.`,
        );
        break;
      case 'server':
        if (error.detail !== undefined) developerWarning(`The server answered: ${error.detail}`);
        break;
      default:
        break;
    }
  }
}
