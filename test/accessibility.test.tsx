import axe from 'axe-core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Profile } from '../src/index.js';
import { Organisation, PASSWORD } from './support/organisation.js';
import { loaded, refusal, renderProfile } from './support/render.js';

// ux-profile.md section 5 and criteria 45, 47 to 49. Colour contrast, reduced motion and the 200 % text size need a real
// browser: they run in e2e/.

/**
 * Structure only (labels, roles, `aria-*`): jsdom cannot judge colour contrast, which the browser tests do. The card is a
 * part of the customer's page, which has the landmarks, so the page-level `region` rule is left to the browser test of the
 * example (where the card sits in a `<main>`).
 */
async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return result.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

const user = () => userEvent.setup();

describe('49. axe finds no structural violation in any state', () => {
  it('closed', async () => {
    await renderProfile(<Profile />);
    await loaded();
    expect(await violations()).toEqual([]);
  });

  it('email open, and with a problem on its fields', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change email address' }));
    await screen.findByRole('textbox', { name: /^New email address/ });
    expect(await violations()).toEqual([]);
    await person.click(screen.getByRole('button', { name: 'Send link' }));
    await screen.findAllByText('Enter the new email address.');
    expect(await violations()).toEqual([]);
  });

  it('password open, and with a problem on its fields', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change password' }));
    await screen.findByLabelText(/^Current password/);
    expect(await violations()).toEqual([]);
    await person.click(screen.getByRole('button', { name: 'Save new password' }));
    await screen.findAllByText('Enter your current password.');
    expect(await violations()).toEqual([]);
  });

  it('sent, pending and cancelled', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change email address' }));
    await person.type(
      await screen.findByRole('textbox', { name: /^New email address/ }),
      'eve.new@example.test',
    );
    await person.type(screen.getByLabelText(/^Current password/), PASSWORD);
    await person.click(screen.getByRole('button', { name: 'Send link' }));
    await screen.findByText('Check your new mailbox');
    expect(await violations()).toEqual([]);
    await person.click(screen.getByRole('button', { name: 'Cancel the change' }));
    await screen.findByText(/The change is cancelled/);
    expect(await violations()).toEqual([]);
  });

  it('a change that waits', async () => {
    await renderProfile(<Profile />, {
      organisation: new Organisation({
        pending: {
          email: 'eve.new@example.test',
          expires_at: new Date(Date.now() + 1_800_000).toISOString(),
        },
      }),
    });
    await loaded();
    expect(await violations()).toEqual([]);
  });

  it('read-only, because the token may not write', async () => {
    await renderProfile(<Profile />, {
      organisation: new Organisation({ scopes: ['rest:read'], locale: 'nl' }),
    });
    await loaded();
    expect(await violations()).toEqual([]);
  });

  it('read-only, because of "log in as"', async () => {
    const person = user();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 403,
      body: { error: 'not_while_logged_in_as', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await person.type(screen.getByRole('textbox', { name: /^Name/ }), ' Jr');
    await person.click(screen.getByRole('button', { name: 'Save' }));
    await refusal();
    expect(await violations()).toEqual([]);
  });

  it('an account without a password', async () => {
    await renderProfile(<Profile />, { organisation: new Organisation({ hasPassword: false }) });
    await loaded();
    expect(await violations()).toEqual([]);
  });

  it('a failed load, loading and signed out', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', {
      status: 500,
      body: { error: 'server_error', message: 'x' },
    });
    await renderProfile(<Profile />, { organisation });
    await refusal();
    expect(await violations()).toEqual([]);
  });

  it('with the card in another language', async () => {
    await renderProfile(<Profile />, { locale: 'de' });
    await screen.findByRole('heading', { name: 'Name und Sprache' });
    expect(await violations()).toEqual([]);
  });
});

describe('48. every field error sets aria-invalid and is linked with aria-describedby', () => {
  it('on the fields of the three sections', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    const name = screen.getByRole('textbox', { name: /^Name/ });
    await person.clear(name);
    await person.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findAllByText('Enter your name.');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name.getAttribute('aria-describedby')).toBeTruthy();
    const described = (name.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    expect(described).toContain('Enter your name.');

    await person.click(screen.getByRole('button', { name: 'Change email address' }));
    await person.click(await screen.findByRole('button', { name: 'Send link' }));
    const address = screen.getByRole('textbox', { name: /^New email address/ });
    await screen.findAllByText('Enter the new email address.');
    expect(address).toHaveAttribute('aria-invalid', 'true');
    const typed = (address.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    expect(typed).toContain('Enter the new email address.');
    expect(screen.getByLabelText(/^Current password/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('the language field links its hint and its problem', async () => {
    const person = user();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 422,
      body: { error: 'validation_failed', message: 'x', errors: { locale: ['x'] } },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    const language = screen.getByLabelText('Language');
    const hint = (language.getAttribute('aria-describedby') ?? '').split(' ');
    expect(hint.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'OrganiseYou writes to you and shows its screens in this language.',
    ]);
    await person.selectOptions(language, 'de');
    await person.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(language).toHaveAttribute('aria-invalid', 'true');
    });
    const both = (language.getAttribute('aria-describedby') ?? '').split(' ');
    expect(both.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'OrganiseYou writes to you and shows its screens in this language.',
      'Choose one of the languages in the list.',
    ]);
  });
});

describe('45. the fields of the first section', () => {
  it('Name carries its attributes, and Language is a labelled select', async () => {
    await renderProfile(<Profile />);
    await loaded();
    const name = screen.getByRole('textbox', { name: /^Name/ });
    expect(name).toHaveAttribute('type', 'text');
    expect(name).toHaveAttribute('name', 'name');
    expect(name).toHaveAttribute('autocomplete', 'name');
    expect(name).toHaveAttribute('maxlength', '255');
    expect(name).toBeRequired();
    const language = screen.getByLabelText('Language');
    expect(language.tagName).toBe('SELECT');
  });

  it('never blocks paste, and shows a password with Show', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change password' }));
    const fresh = await screen.findByLabelText<HTMLInputElement>(/^New password/);
    expect(fresh).not.toHaveAttribute('onpaste');
    expect(fresh).not.toHaveAttribute('readonly');
    await person.click(fresh);
    await person.paste('a-pasted-password-1');
    expect(fresh.value).toBe('a-pasted-password-1');
    const show = screen.getAllByRole('button', { name: 'Show password' })[1] as HTMLElement;
    expect(show).toHaveAttribute('aria-pressed', 'false');
    await person.click(show);
    expect(show).toHaveAttribute('aria-pressed', 'true');
    expect(fresh).toHaveAttribute('type', 'text');
    expect(show).toHaveFocus();
  });
});

describe('47. the keyboard alone', () => {
  it('Tab order with everything closed: Name, Language, Save, Change email address, Change password, footer links', async () => {
    const person = user();
    await renderProfile(<Profile footer={<a href="https://example.test/privacy">Privacy</a>} />);
    await loaded();
    const order: string[] = [];
    for (let step = 0; step < 6; step += 1) {
      await person.tab();
      const focused = document.activeElement as HTMLElement;
      order.push(focused.getAttribute('name') ?? focused.textContent?.trim() ?? focused.tagName);
    }
    expect(order).toEqual([
      'name',
      'locale',
      'Save',
      'Change email address',
      'Change password',
      'Privacy',
    ]);
  });

  it('Tab order with the email form open: New email address, Current password, Show, Send link, Keep current address, then Change password', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change email address' }));
    const order: string[] = [];
    // Focus is on New email address already
    order.push((document.activeElement as HTMLElement).getAttribute('name') ?? '');
    for (let step = 0; step < 5; step += 1) {
      await person.tab();
      const focused = document.activeElement as HTMLElement;
      order.push(focused.getAttribute('name') ?? focused.textContent?.trim() ?? focused.tagName);
    }
    expect(order).toEqual([
      'email',
      'current-password',
      'Show password',
      'Send link',
      'Keep current address',
      'Change password',
    ]);
  });

  it('Tab order with the password form open: Current password, Show, New password, Show, Save new password, Keep current password', async () => {
    const person = user();
    await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change password' }));
    const order: string[] = [];
    order.push((document.activeElement as HTMLElement).getAttribute('name') ?? '');
    for (let step = 0; step < 5; step += 1) {
      await person.tab();
      const focused = document.activeElement as HTMLElement;
      order.push(focused.getAttribute('name') ?? focused.textContent?.trim() ?? focused.tagName);
    }
    expect(order).toEqual([
      'current-password',
      'Show password',
      'new-password',
      'Show password',
      'Save new password',
      'Keep current password',
    ]);
  });

  it('Enter in a field submits that section only', async () => {
    const person = user();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    await person.click(screen.getByRole('button', { name: 'Change email address' }));
    await person.type(
      await screen.findByRole('textbox', { name: /^New email address/ }),
      'eve.new@example.test',
    );
    await person.type(screen.getByLabelText(/^Current password/), `${PASSWORD}{Enter}`);
    await screen.findByText('Check your new mailbox');
    expect(organisation.callsTo('POST /rest/me/email')).toHaveLength(1);
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(0);
  });
});
