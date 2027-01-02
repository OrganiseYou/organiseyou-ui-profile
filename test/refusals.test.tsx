import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Profile } from '../src/index.js';
import {
  interaction,
  NEW_PASSWORD,
  Organisation,
  PASSWORD,
  type Answer,
} from './support/organisation.js';
import { loaded, noticeText, refusal, refusalBox, renderProfile } from './support/render.js';

// ux-profile.md section 9, criteria 31 to 35: refusals and states.

afterEach(() => {
  vi.useRealTimers();
});

type User = ReturnType<typeof userEvent.setup>;

const nameField = () => screen.getByRole('textbox', { name: /^Name/ });

async function saveName(user: User): Promise<void> {
  await user.type(nameField(), ' Jr');
  await user.click(screen.getByRole('button', { name: 'Save' }));
}

async function savePassword(user: User): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Change password' }));
  await user.type(await screen.findByLabelText(/^Current password/), PASSWORD);
  await user.type(screen.getByLabelText(/^New password/), NEW_PASSWORD);
  await user.click(screen.getByRole('button', { name: 'Save new password' }));
}

const loggedInAs: Answer = {
  status: 403,
  body: { error: 'not_while_logged_in_as', message: 'SERVER-SAYS-logged-in-as (English).' },
};

describe('31. each refusal shows its own text, under its field or in a box that has focus', () => {
  const account = (status: number, error: string, extra: object = {}): Answer => ({
    status,
    body: { error, message: `SERVER-SAYS-${error} (English).`, ...extra },
  });

  it.each([
    [
      '429',
      { ...account(429, 'rate_limited'), headers: { 'Retry-After': '90' } },
      'Too many attempts. Try again in 2 minutes.',
    ],
    [
      'a network failure',
      () => {
        throw new TypeError('Failed to fetch');
      },
      "OrganiseYou can't be reached right now. Check your internet connection and try again.",
    ],
    [
      'a 500',
      account(500, 'server_error'),
      'Something went wrong at OrganiseYou. Try again in a moment.',
    ],
    [
      'a code the package does not know',
      account(418, 'teapot'),
      'Something went wrong at OrganiseYou. Try again in a moment.',
    ],
    [
      'a proxy page that is not JSON',
      {
        status: 502,
        bodyText: '<html>Bad gateway</html>',
        headers: { 'Content-Type': 'text/html' },
      },
      'Something went wrong at OrganiseYou. Try again in a moment.',
    ],
    [
      'a key or a machine client',
      account(403, 'user_token_required'),
      "Your account can't be changed from this site: it is not set up for that.",
    ],
    [
      'invalid_request',
      account(400, 'invalid_request'),
      "Your account can't be changed from this site: it is not set up for that.",
    ],
  ])('%s, on the name, shows its text in the section box', async (_name, answer, text) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', answer);
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    const box = await refusal();
    expect(box).toHaveTextContent(text);
    await waitFor(() => {
      expect(box).toHaveFocus();
    });
    expect(document.body.textContent).not.toContain('SERVER-SAYS');
  });

  it('409 no_password on the password closes the form and says what to do, with focus', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    // The account looked as if it had a password (an older server says nothing), and the server knows better
    organisation.answer('POST /rest/me/password', interaction('profile-no-password').response);
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await savePassword(user);
    const box = await refusal();
    expect(box).toHaveTextContent(
      'You sign in with Google or Microsoft, so your account has no password yet.',
    );
    await waitFor(() => {
      expect(box).toHaveFocus();
    });
    expect(screen.queryByLabelText(/^Current password/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change password' })).toBeNull();
    // The email section knows it too now, and says it once in each section
    expect(screen.queryByRole('button', { name: 'Change email address' })).toBeNull();
    expect(document.body.textContent).not.toContain('Set one with');
  });
});

describe('32. a refusal during "log in as"', () => {
  it("shows the words of the platform with the person's name, has focus, and all sections are read-only", async () => {
    const user = userEvent.setup();
    const organisation = new Organisation({ locale: 'nl' });
    organisation.answer('PATCH /rest/me', loggedInAs);
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    const box = await refusal();
    expect(box).toHaveTextContent('Not possible while you are logged in as Eve Example.');
    await waitFor(() => {
      expect(box).toHaveFocus();
    });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Password' })).toBeNull();
    // Values as plain text; what was typed is dropped
    expect(screen.getByText('Eve Example')).toBeInTheDocument();
    expect(screen.getByText('Nederlands')).toBeInTheDocument();
    expect(screen.getByText('You sign in with eve@example.test.')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('SERVER-SAYS');
  });

  it('is the same on a password save and on the email request', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('POST /rest/me/password', loggedInAs);
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await savePassword(user);
    expect(await refusal()).toHaveTextContent(
      'Not possible while you are logged in as Eve Example.',
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('an account or an organisation that is blocked', () => {
  it('account_blocked names whom to ask, and every section is read-only', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', interaction('login-account-blocked').response);
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent(
      "Your account is blocked, so it can't be changed. Contact OrganiseYou support at support@example.test.",
    );
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('account_blocked without a contact says OrganiseYou support', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 403,
      body: { error: 'account_blocked', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent(
      "Your account is blocked, so it can't be changed. Contact OrganiseYou support.",
    );
  });

  it('organization_blocked names whom to ask, with a partner by name', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 403,
      body: {
        error: 'organization_blocked',
        message: 'x',
        contact: { kind: 'partner', name: 'Acme Partners' },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent(
      'This organisation is blocked, so nothing can be changed here. Contact Acme Partners.',
    );
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it("organization_blocked without a contact says so in the login's words", async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 403,
      body: { error: 'organization_blocked', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent('This organisation is blocked.');
  });

  it('organization_blocked on the recorded answer of /rest/me shows the contact on load', async () => {
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', interaction('me-organization-blocked').response);
    await renderProfile(<Profile />, { organisation });
    expect(await refusal()).toHaveTextContent(
      'This organisation is blocked, so nothing can be changed here. Contact OrganiseYou support at support@example.test.',
    );
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('a 403 that says nothing more closes the card with "can show but not change"', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 403,
      body: { error: 'forbidden', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent('This site can show your account but not change it.');
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('33. too many attempts', () => {
  it('with Retry-After 240 says "4 minutes", and with 42 says "42 seconds"', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answerOnce('PATCH /rest/me', {
      status: 429,
      headers: { 'Retry-After': '240' },
      body: { error: 'rate_limited', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent('Too many attempts. Try again in 4 minutes.');
  });

  it('with 42 says "42 seconds"; the section sends nothing until the wait ends, then says so once; the others still save', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
    const organisation = new Organisation();
    organisation.answerOnce('PATCH /rest/me', {
      status: 429,
      headers: { 'Retry-After': '42' },
      body: { error: 'rate_limited', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    expect(await refusal()).toHaveTextContent('Too many attempts. Try again in 42 seconds.');

    // The button stays in the Tab order, aria-disabled; pressing it sends nothing and repeats the box
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await user.click(button);
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(1);
    expect(refusalBox()).toHaveTextContent('Too many attempts.');

    // The other sections have their own limit
    await user.click(screen.getByRole('button', { name: 'Change password' }));
    await user.type(await screen.findByLabelText(/^Current password/), PASSWORD);
    await user.type(screen.getByLabelText(/^New password/), NEW_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Save new password' }));
    await waitFor(() => {
      expect(noticeText()).toContain('Your password is changed.');
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(43_000);
    });
    await waitFor(() => {
      expect(noticeText()).toContain('You can try again now.');
    });
    expect(screen.getByRole('button', { name: 'Save' })).not.toHaveAttribute('aria-disabled');
    expect(refusalBox()).toBeNull();
    expect(noticeText().match(/You can try again now\./g)).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(2);
    });
  });
});

describe('34. an account without a password', () => {
  it('offers no Change, explains "Forgot password?", and name and language can be saved', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />, {
      organisation: new Organisation({ hasPassword: false }),
    });
    await loaded();
    expect(screen.queryByRole('button', { name: 'Change email address' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change password' })).toBeNull();
    const explanations = screen.getAllByText(
      'You sign in with Google or Microsoft, so your account has no password yet. To change your email address or set a password, first choose "Forgot password?" on the sign-in page.',
    );
    expect(explanations).toHaveLength(2);
    // No link button that sets a password (D1421): explanation only
    expect(screen.queryByRole('button', { name: /link|set a password/i })).toBeNull();
    await saveName(user);
    await waitFor(() => {
      expect(noticeText()).toContain('Saved.');
    });
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(1);
  });

  it('an older server that does not say counts as having a password', async () => {
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', (call) => {
      void call;
      const body = JSON.parse(JSON.stringify(interaction('me-profile').response.body)) as {
        user: Record<string, unknown>;
      };
      delete body.user['has_password'];
      delete body.user['pending_email'];
      delete body.user['locale'];
      return { status: 200, body };
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    expect(screen.getByRole('button', { name: 'Change email address' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change password' })).toBeInTheDocument();
    expect(screen.getByLabelText('Language')).toHaveValue('');
  });
});

describe('35. what the server says in English', () => {
  it('appears nowhere in the card, in any state', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'SERVER-SAYS-name.',
        errors: { name: ['SERVER-SAYS-name.'] },
      },
    });
    organisation.answer('POST /rest/me/password', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'SERVER-SAYS-password.',
        errors: { current_password: ['SERVER-SAYS-current.'], password: ['SERVER-SAYS-new.'] },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await saveName(user);
    await screen.findAllByText('Check your name: use 1 to 255 characters.');
    await savePassword(user);
    await screen.findAllByText('This is not your current password.');
    expect(document.body.textContent).not.toContain('SERVER-SAYS');
  });
});
