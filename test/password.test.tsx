import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Profile, usePasswordChange } from '../src/index.js';
import { NEW_PASSWORD, Organisation, PASSWORD } from './support/organisation.js';
import { loaded, noticeText, refusal, renderProfile, signedInClient } from './support/render.js';

// ux-profile.md section 9, criteria 25 to 30: the password.

type User = ReturnType<typeof userEvent.setup>;

const changeButton = () => screen.getByRole('button', { name: 'Change password' });
const current = () => screen.getByLabelText<HTMLInputElement>(/^Current password/);
const fresh = () => screen.getByLabelText<HTMLInputElement>(/^New password/);
const save = () => screen.getByRole('button', { name: 'Save new password' });

async function open(user: User): Promise<void> {
  await user.click(changeButton());
  await screen.findByLabelText(/^Current password/);
}

async function change(user: User, now: string, next: string): Promise<void> {
  if (now !== '') await user.type(current(), now);
  if (next !== '') await user.type(fresh(), next);
  await user.click(save());
}

describe('25. opening the form', () => {
  it('puts focus on Current password and describes Save with the consequence line above it', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    const button = changeButton();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls');
    await open(user);
    expect(current()).toHaveFocus();
    const line = screen.getByText(/When you save, you are signed out everywhere else/);
    expect(line).toHaveTextContent('You stay signed in here.');
    expect(save()).toHaveAttribute('aria-describedby', line.id);
    expect(line.compareDocumentPosition(save()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toBe(
      current().closest('form'),
    );
  });

  it('carries current-password and new-password, minlength 8, and the hidden username', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    expect(current()).toHaveAttribute('autocomplete', 'current-password');
    expect(current()).toHaveAttribute('name', 'current-password');
    expect(current()).toHaveAttribute('type', 'password');
    expect(fresh()).toHaveAttribute('autocomplete', 'new-password');
    expect(fresh()).toHaveAttribute('name', 'new-password');
    expect(fresh()).toHaveAttribute('minlength', '8');
    expect(fresh()).toHaveAttribute('type', 'password');
    const username = current().closest('form')?.querySelector('input[name="username"]');
    expect(username).toHaveAttribute('autocomplete', 'username');
    expect(username).toHaveAttribute('hidden');
    expect((username as HTMLInputElement).value).toBe('eve@example.test');
    // One new-password field with Show, and no "confirm" field
    expect(screen.getAllByRole('button', { name: 'Show password' })).toHaveLength(2);
    expect(screen.queryByLabelText(/confirm|repeat/i)).toBeNull();
    // The hint is the field's description, and nothing else is
    const described = (fresh().getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(['At least 8 characters, and not your current password.']);
  });

  it('"Keep current password" closes it, forgets both fields and puts focus back on the button', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await user.type(current(), 'abc');
    await user.click(screen.getByRole('button', { name: 'Keep current password' }));
    expect(changeButton()).toHaveFocus();
    await open(user);
    expect(current().value).toBe('');
  });
});

describe('26. a password that cannot be saved', () => {
  it.each([
    ['an empty current password', '', 'abcdefgh-1', 'Enter your current password.', 'current'],
    ['an empty new password', PASSWORD, '', 'Enter a new password.', 'fresh'],
    ['a new password under 8 characters', PASSWORD, 'abc', 'Use at least 8 characters.', 'fresh'],
    [
      'a new password equal to the current one',
      PASSWORD,
      PASSWORD,
      'Choose a password that is different from your current one.',
      'fresh',
    ],
  ])(
    '%s sends nothing and shows its own text under the field',
    async (_name, now, next, text, where) => {
      const user = userEvent.setup();
      const { organisation } = await renderProfile(<Profile />);
      await loaded();
      await open(user);
      await change(user, now, next);
      expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
      const field = where === 'current' ? current() : fresh();
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveFocus();
      expect(organisation.callsTo('POST /rest/me/password')).toHaveLength(0);
    },
  );

  it('a wrong current password shows its text and empties the field', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await change(user, 'exchange-wrong-password', NEW_PASSWORD);
    expect(
      (await screen.findAllByText('This is not your current password.')).length,
    ).toBeGreaterThan(0);
    expect(current().value).toBe('');
    expect(current()).toHaveFocus();
    // The new password is kept for the next try
    expect(fresh().value).toBe(NEW_PASSWORD);
  });

  it('a password the server refuses shows its own text under New password', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('POST /rest/me/password', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'x',
        errors: { password: ['The password field must be at least 8 characters.'] },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await change(user, PASSWORD, 'abcdefgh-1');
    expect(
      (
        await screen.findAllByText(
          'Choose another password: at least 8 characters, and not your current one.',
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText('The password field must be at least 8 characters.')).toBeNull();
  });
});

describe('27. a saved password', () => {
  it('removes the form, puts focus on "Change password", says what happened, and the person stays signed in', async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const { organisation, client } = await renderProfile(<Profile onPasswordChanged={onChanged} />);
    await loaded();
    await open(user);
    await change(user, PASSWORD, NEW_PASSWORD);
    await waitFor(() => {
      expect(noticeText()).toContain(
        'Your password is changed. You stay signed in here, and you are signed out everywhere else. We sent a notice to eve@example.test.',
      );
    });
    expect(screen.queryByLabelText(/^Current password/)).toBeNull();
    await waitFor(() => {
      expect(changeButton()).toHaveFocus();
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(organisation.callsTo('POST /rest/me/password')[0]?.body).toEqual({
      current_password: PASSWORD,
      password: NEW_PASSWORD,
    });
    expect(client.session.state.status).toBe('signedIn');
    await expect(client.account.get()).resolves.toMatchObject({
      user: { email: 'eve@example.test' },
    });
    expect(within(document.body).queryByDisplayValue(NEW_PASSWORD)).toBeNull();
    expect(document.body.textContent).not.toContain(NEW_PASSWORD);
  });

  it('clears the saved notice when the form is opened again', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />);
    await loaded();
    await open(user);
    await change(user, PASSWORD, NEW_PASSWORD);
    await waitFor(() => {
      expect(noticeText()).toContain('Your password is changed.');
    });
    await open(user);
    expect(noticeText()).not.toContain('Your password is changed.');
  });
});

describe('28. the other sessions of the person', () => {
  it('end: a second session finds out at its next call, and the session that changed it keeps working', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    const mine = await signedInClient(organisation);
    const other = await signedInClient(organisation);
    await renderProfile(<Profile />, { organisation, client: mine });
    await loaded();
    await open(user);
    await change(user, PASSWORD, NEW_PASSWORD);
    await waitFor(() => {
      expect(noticeText()).toContain('Your password is changed.');
    });

    await expect(other.account.get()).rejects.toMatchObject({ kind: 'signedOut' });
    expect(other.session.state).toMatchObject({ status: 'signedOut', reason: 'sessionEnded' });
    await expect(mine.account.get()).resolves.toBeDefined();
    expect(mine.session.state.status).toBe('signedIn');
  });
});

describe('29. the network fails while saving', () => {
  it('says it cannot tell whether the password was saved, and keeps both fields', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('POST /rest/me/password', () => {
      throw new TypeError('Failed to fetch');
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await change(user, PASSWORD, NEW_PASSWORD);
    expect(await refusal()).toHaveTextContent(
      "OrganiseYou didn't answer, so we can't tell whether your new password was saved.",
    );
    expect(current().value).toBe(PASSWORD);
    expect(fresh().value).toBe(NEW_PASSWORD);
  });
});

describe('30. a double press', () => {
  it('on Save new password sends one request', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    let release: (() => void) | undefined;
    organisation.answer(
      'POST /rest/me/password',
      () =>
        new Promise((resolve) => {
          release = () => {
            resolve({ status: 200, body: { status: 'password_changed' } });
          };
        }),
    );
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await open(user);
    await change(user, PASSWORD, NEW_PASSWORD);
    await user.click(await screen.findByRole('button', { name: 'Saving…' }));
    release?.();
    await waitFor(() => {
      expect(noticeText()).toContain('Your password is changed.');
    });
    expect(organisation.callsTo('POST /rest/me/password')).toHaveLength(1);
  });
});

describe('the hook', () => {
  it('keeps no password, in its state or its answer', async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    function Own() {
      const password = usePasswordChange();
      seen.push({ ...password });
      return (
        <button
          type="button"
          onClick={() => {
            void password.save({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
          }}
        >
          go
        </button>
      );
    }
    const { organisation } = await renderProfile(<Own />);
    await user.click(screen.getByRole('button', { name: 'go' }));
    await waitFor(() => {
      expect(organisation.callsTo('POST /rest/me/password')).toHaveLength(1);
    });
    await waitFor(() => {
      expect(JSON.stringify(seen.at(-1))).toContain('"status":"saved"');
    });
    expect(JSON.stringify(seen)).not.toContain(NEW_PASSWORD);
    expect(JSON.stringify(seen)).not.toContain(PASSWORD);
  });
});
