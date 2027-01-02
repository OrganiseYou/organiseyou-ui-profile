import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Profile, useEmailChange } from '../src/index.js';
import { CONFIRMED_URL, Organisation, PASSWORD } from './support/organisation.js';
import { loaded, noticeText, refusal, renderProfile } from './support/render.js';

// ux-profile.md section 9, criteria 14 to 24: the email address.

afterEach(() => {
  vi.useRealTimers();
});

type User = ReturnType<typeof userEvent.setup>;

const changeButton = () => screen.getByRole('button', { name: 'Change email address' });
const newAddress = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: /^New email address/ });
const currentPassword = () => screen.getByLabelText<HTMLInputElement>(/^Current password/);
const sendLink = () => screen.getByRole('button', { name: 'Send link' });

async function open(user: User): Promise<void> {
  await user.click(changeButton());
  await screen.findByRole('textbox', { name: /^New email address/ });
}

async function ask(user: User, address: string, password: string = PASSWORD): Promise<void> {
  await user.type(newAddress(), address);
  if (password !== '') await user.type(currentPassword(), password);
  await user.click(sendLink());
}

function pendingIn(minutes: number, email = 'eve.new@example.test') {
  return { email, expires_at: new Date(Date.now() + minutes * 60_000).toISOString() };
}

describe('14. opening the form', () => {
  it('has aria-expanded=false and aria-controls; pressing it shows the form with focus on New email address', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    const button = changeButton();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls');
    await user.click(button);
    const field = await screen.findByRole('textbox', { name: /^New email address/ });
    expect(field).toHaveFocus();
    // The form is the button's control, and it is in the page now
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toBe(
      field.closest('form'),
    );
    expect(screen.queryByRole('button', { name: 'Change email address' })).toBeNull();
  });

  it('carries the fields of the design: types, names, autocomplete, and the hidden username', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    const field = newAddress();
    expect(field).toHaveAttribute('type', 'email');
    expect(field).toHaveAttribute('name', 'email');
    expect(field).toHaveAttribute('autocomplete', 'email');
    expect(field).toHaveAttribute('inputmode', 'email');
    expect(field).toHaveAttribute('autocapitalize', 'none');
    expect(field).toHaveAttribute('spellcheck', 'false');
    expect(field).toHaveAttribute('maxlength', '254');
    expect(field).toBeRequired();
    const secret = currentPassword();
    expect(secret).toHaveAttribute('type', 'password');
    expect(secret).toHaveAttribute('name', 'current-password');
    expect(secret).toHaveAttribute('autocomplete', 'current-password');
    expect(secret).toBeRequired();
    const username = field.closest('form')?.querySelector('input[name="username"]');
    expect(username).toHaveAttribute('type', 'email');
    expect(username).toHaveAttribute('autocomplete', 'username');
    expect(username).toHaveAttribute('hidden');
    expect((username as HTMLInputElement).value).toBe('eve@example.test');
  });

  it('closes again with "Keep current address", forgets what was typed and puts focus on the button', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await user.type(newAddress(), 'x@example.test');
    await user.click(screen.getByRole('button', { name: 'Keep current address' }));
    expect(changeButton()).toHaveFocus();
    await open(user);
    expect(newAddress().value).toBe('');
  });
});

describe('15. an address that cannot be asked for', () => {
  it.each([
    ['empty', '', 'Enter the new email address.'],
    ['malformed', 'eve-at-example', 'Enter an email address like name@example.com.'],
    ['255 characters', `${'a'.repeat(243)}@example.test`, 'This email address is too long.'],
    [
      'the current address, in any letter case',
      'EVE@Example.TEST',
      'This is already your email address. Enter a different one.',
    ],
  ])('%s sends nothing and shows its text', async (_name, typed, text) => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    await open(user);
    const field = newAddress();
    field.removeAttribute('maxlength');
    await user.type(currentPassword(), PASSWORD);
    if (typed !== '') {
      await user.click(field);
      await user.paste(typed);
    }
    await user.click(sendLink());
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveFocus();
    expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(0);
    // Nothing was sent, so nothing is forgotten
    expect(currentPassword().value).toBe(PASSWORD);
  });

  it('an empty current password sends nothing and shows its text under the field', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test', '');
    expect((await screen.findAllByText('Enter your current password.')).length).toBeGreaterThan(0);
    expect(currentPassword()).toHaveFocus();
    expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(0);
  });
});

describe('16. a request that the server took', () => {
  it('closes the form and shows "Check your new mailbox", the address as typed and the current one, with focus on its first line', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const onRequested = vi.fn();
    const { organisation } = await renderProfile(
      <Profile onSaved={onSaved} onEmailChangeRequested={onRequested} />,
    );
    await loaded();
    await open(user);
    await ask(user, ' Eve.New@Example.test ');
    const title = await screen.findByText('Check your new mailbox');
    await waitFor(() => {
      expect(title).toHaveFocus();
    });
    const box = title.closest('[data-kind="notice"]') as HTMLElement;
    expect(box).toHaveTextContent('We sent a mail to Eve.New@Example.test.');
    expect(box).toHaveTextContent('Until then, you sign in with eve@example.test.');
    expect(box).toHaveTextContent("We also let eve@example.test know, in case this wasn't you.");
    expect(box).toHaveTextContent('No mail after a few minutes?');
    expect(screen.queryByRole('textbox', { name: /^New email address/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel the change' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send the link again' })).toBeInTheDocument();
    expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(1);
    expect(onSaved).toHaveBeenCalledWith(
      'email_requested',
      expect.objectContaining({ email: 'eve@example.test' }),
    );
    expect(onRequested).toHaveBeenCalledTimes(1);
  });

  it('sends the address trimmed, and no redirect address unless the page has one', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await ask(user, '  eve.new@example.test ');
    await screen.findByText('Check your new mailbox');
    expect(organisation.callsTo('POST /rest/me/email')[0]?.body).toEqual({
      email: 'eve.new@example.test',
      current_password: PASSWORD,
    });
  });
});

describe('17. a free address and a taken one', () => {
  it('get the same words, word for word', async () => {
    const texts: string[] = [];
    for (const address of ['free.address@example.test', 'taken.address@example.test']) {
      const user = userEvent.setup();
      const organisation = new Organisation();
      // Another account has the second address: the server still answers 202, and keeps the change open like any other
      await renderProfile(<Profile />, { organisation });
      await loaded();
      await open(user);
      await ask(user, address);
      const title = await screen.findByText('Check your new mailbox');
      texts.push(
        (title.closest('[data-kind="notice"]') as HTMLElement).textContent?.replaceAll(
          address,
          ':address',
        ) ?? '',
      );
      cleanup();
    }
    expect(texts[0]).toBe(texts[1]);
    expect(texts[0]).not.toMatch(/already has|has an account|taken|exists/i);
  });
});

describe('18. after any answer to the request', () => {
  it('no password is held by the hook or present in the page', async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    function Own() {
      const change = useEmailChange();
      seen.push({ ...change });
      return (
        <button
          type="button"
          onClick={() => {
            void change.request({ email: 'eve.new@example.test', currentPassword: PASSWORD });
          }}
        >
          go
        </button>
      );
    }
    const organisation = new Organisation();
    await renderProfile(<Own />, { organisation });
    await user.click(screen.getByRole('button', { name: 'go' }));
    await waitFor(() => {
      expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(1);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(JSON.stringify(seen)).not.toContain(PASSWORD);
  });

  it('empties the field whatever the answer was, a refusal too', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('POST /rest/me/email', {
      status: 500,
      body: { error: 'server_error', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    await refusal();
    expect(currentPassword().value).toBe('');
    expect(within(document.body).queryByDisplayValue(PASSWORD)).toBeNull();
    // The address stays, so the person can press again after typing the password
    expect(newAddress().value).toBe('eve.new@example.test');
  });
});

describe('19. a wrong current password', () => {
  it('shows its text under Current password and empties it', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test', 'exchange-wrong-password');
    expect(
      (await screen.findAllByText('This is not your current password.')).length,
    ).toBeGreaterThan(0);
    expect(currentPassword().value).toBe('');
    expect(currentPassword()).toHaveAttribute('aria-invalid', 'true');
    expect(currentPassword()).toHaveFocus();
  });

  it('shows the text for an address the server refuses under New email address', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('POST /rest/me/email', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'x',
        errors: { email: ['The email field must be a valid email address.'] },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    expect(
      (
        await screen.findAllByText(
          'Check the new email address: it must be a valid address, different from your current one.',
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText('The email field must be a valid email address.')).toBeNull();
  });
});

describe('20. cancelling the change', () => {
  it('sends one DELETE, says the change is cancelled, and puts focus on "Change email address"', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { organisation } = await renderProfile(<Profile onSaved={onSaved} />);
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    await screen.findByText('Check your new mailbox');
    const cancel = screen.getByRole('button', { name: 'Cancel the change' });
    await user.click(cancel);
    await user.click(screen.queryByRole('button', { name: 'Cancelling…' }) ?? cancel);
    await waitFor(() => {
      expect(noticeText()).toContain(
        'The change is cancelled. You keep signing in with eve@example.test.',
      );
    });
    expect(organisation.callsTo('DELETE /rest/me/email')).toHaveLength(1);
    await waitFor(() => {
      expect(changeButton()).toHaveFocus();
    });
    expect(screen.queryByText('Check your new mailbox')).toBeNull();
    expect(onSaved).toHaveBeenCalledWith('email_cancelled', expect.anything());
  });
});

describe('21 and 22. a change that waits, after a reload or on another device', () => {
  const waiting = () => new Organisation({ pending: pendingIn(30) });

  it('shows the pending text with the time, "Cancel the change" and "Send the link again", and no password is asked', async () => {
    await renderProfile(<Profile />, { organisation: waiting() });
    await loaded();
    const text = noticeText();
    expect(text).toMatch(
      /A change to eve\.new@example\.test is waiting\. Open the link we sent there before .*\d:\d\d.* Until then, you sign in with eve@example\.test\./,
    );
    expect(screen.getByRole('button', { name: 'Cancel the change' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send the link again' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change email address' })).toBeNull();
  });

  it('"Cancel the change" sends one DELETE', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />, { organisation: waiting() });
    await loaded();
    await user.click(screen.getByRole('button', { name: 'Cancel the change' }));
    await waitFor(() => {
      expect(noticeText()).toContain('The change is cancelled.');
    });
    expect(organisation.callsTo('DELETE /rest/me/email')).toHaveLength(1);
    expect(organisation.state.pending).toBeUndefined();
  });

  it('"Send the link again" opens the form with the new address filled and Current password empty', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />, { organisation: waiting() });
    await loaded();
    await user.click(screen.getByRole('button', { name: 'Send the link again' }));
    expect(newAddress().value).toBe('eve.new@example.test');
    expect(currentPassword().value).toBe('');
    expect(newAddress()).toHaveFocus();
  });

  it('"Keep current address" after that goes back to the waiting change', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />, { organisation: waiting() });
    await loaded();
    await user.click(screen.getByRole('button', { name: 'Send the link again' }));
    await user.click(screen.getByRole('button', { name: 'Keep current address' }));
    expect(noticeText()).toContain('A change to eve.new@example.test is waiting.');
    expect(screen.getByRole('button', { name: 'Send the link again' })).toHaveFocus();
  });
});

describe('23. looking again when the tab comes back', () => {
  const comeBack = async (): Promise<void> => {
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
  };

  it('reads GET /rest/me once, not again within 10 seconds, and says when the address changed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const organisation = new Organisation({ pending: pendingIn(30) });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    const reads = () => organisation.callsTo('GET /rest/me').length;
    const before = reads();

    // Still waiting: nothing to say
    await comeBack();
    await waitFor(() => {
      expect(reads()).toBe(before + 1);
    });
    await comeBack();
    await comeBack();
    expect(reads()).toBe(before + 1);
    expect(noticeText()).toContain('A change to eve.new@example.test is waiting.');

    // The link was opened elsewhere; 11 seconds later the tab comes back
    organisation.state.email = 'eve.new@example.test';
    organisation.state.pending = undefined;
    vi.setSystemTime(Date.now() + 11_000);
    await comeBack();
    await waitFor(() => {
      expect(noticeText()).toContain(
        'Your email address is now eve.new@example.test. Sign in with it from now on.',
      );
    });
    expect(reads()).toBe(before + 2);
    expect(screen.queryByRole('button', { name: 'Cancel the change' })).toBeNull();
    expect(screen.getByText('You sign in with eve.new@example.test.')).toBeInTheDocument();
  });

  it('says the change was cancelled when nothing waits and the address is the old one', async () => {
    const organisation = new Organisation({ pending: pendingIn(30) });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    organisation.state.pending = undefined;
    await comeBack();
    await waitFor(() => {
      expect(noticeText()).toContain(
        'The change to eve.new@example.test was cancelled. You keep signing in with eve@example.test.',
      );
    });
  });

  it('says the link has expired when it has run out', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const organisation = new Organisation({ pending: pendingIn(5) });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    organisation.state.pending = undefined;
    vi.setSystemTime(Date.now() + 6 * 60_000);
    await comeBack();
    await waitFor(() => {
      expect(noticeText()).toContain(
        'The link to eve.new@example.test has expired, so your address was not changed.',
      );
    });
  });

  it('does not look while no change waits', async () => {
    const organisation = new Organisation();
    await renderProfile(<Profile />, { organisation });
    await loaded();
    const before = organisation.callsTo('GET /rest/me').length;
    await comeBack();
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(before);
  });
});

describe('24. the confirm address', () => {
  it('goes with the request as redirect_url', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile confirmedUrl={CONFIRMED_URL} />);
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    await screen.findByText('Check your new mailbox');
    expect(organisation.callsTo('POST /rest/me/email')[0]?.body).toEqual({
      email: 'eve.new@example.test',
      current_password: PASSWORD,
      redirect_url: CONFIRMED_URL,
    });
  });

  it('is named in the console when it is not listed, and the person is told to ask the site', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderProfile(<Profile confirmedUrl="https://elsewhere.example.test/account" />);
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    expect(await refusal()).toHaveTextContent(
      'Changing your email address is not set up for this site yet. Tell the people who run this site.',
    );
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes('https://elsewhere.example.test/account'),
      ),
    ).toBe(true);
    // The password is gone, the address is kept
    expect(within(document.body).queryByDisplayValue(PASSWORD)).toBeNull();
  });
});

describe('30. a double press', () => {
  it('on Send link sends one request', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    let release: (() => void) | undefined;
    organisation.answer(
      'POST /rest/me/email',
      () =>
        new Promise((resolve) => {
          release = () => {
            resolve({ status: 202, body: { status: 'email_change_sent' } });
          };
        }),
    );
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await ask(user, 'eve.new@example.test');
    await user.click(await screen.findByRole('button', { name: 'Sending…' }));
    release?.();
    await screen.findByText('Check your new mailbox');
    expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(1);
  });

  it('on Cancel the change sends one request', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation({ pending: pendingIn(30) });
    let release: (() => void) | undefined;
    organisation.answer(
      'DELETE /rest/me/email',
      () =>
        new Promise((resolve) => {
          release = () => {
            resolve({ status: 200, body: { status: 'email_change_cancelled' } });
          };
        }),
    );
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await user.click(screen.getByRole('button', { name: 'Cancel the change' }));
    await user.click(await screen.findByRole('button', { name: 'Cancelling…' }));
    release?.();
    await waitFor(() => {
      expect(noticeText()).toContain('The change is cancelled.');
    });
    expect(organisation.callsTo('DELETE /rest/me/email')).toHaveLength(1);
  });
});
