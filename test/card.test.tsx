import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Profile } from '../src/index.js';
import { interaction, Organisation } from './support/organisation.js';
import { loaded, noticeText, refusal, renderProfile } from './support/render.js';

// ux-profile.md section 9, criteria 1 to 7: the card. The SDK is real; its `fetch` serves the answers of conformance set
// 11, and what no recording holds is scripted in the same shape.

afterEach(() => {
  vi.useRealTimers();
});

describe('1. the heading and the one-account line', () => {
  it('show above the first section, with the organisation name', async () => {
    await renderProfile(<Profile />);
    await loaded();
    const heading = screen.getByRole('heading', { name: 'Your OrganiseYou account' });
    expect(heading.tagName).toBe('H2');
    const line = screen.getByText(/You use this one account on OrganiseYou/);
    expect(line).toHaveTextContent('not only in Acme.');
    const first = screen.getByRole('heading', { name: 'Name and language' });
    expect(heading.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(line.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('show while the card loads, with no field', async () => {
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', () => new Promise(() => undefined) as never);
    await renderProfile(<Profile />, { organisation });
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeInTheDocument();
    expect(screen.getByText(/not only here\./)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('form')).toBeNull();
  });

  it('show when the card could not be loaded', async () => {
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', {
      status: 500,
      body: { error: 'server_error', message: 'boom' },
    });
    await renderProfile(<Profile />, { organisation });
    await refusal();
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeInTheDocument();
    expect(screen.getByText(/You use this one account/)).toBeInTheDocument();
  });

  it('show when the token may not write', async () => {
    await renderProfile(<Profile />, {
      organisation: new Organisation({ scopes: ['rest:read'] }),
    });
    await screen.findByText(/This site can show your account but not change it/);
    expect(screen.getByText(/You use this one account/)).toBeInTheDocument();
  });
});

describe('2. the line is the description of the card', () => {
  it('is the card section aria-describedby, and an empty override shows the package text and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = await renderProfile(
      <Profile
        texts={{ en: { 'profile.card.one_account': '', 'profile.card.title': 'Your account' } }}
      />,
    );
    await loaded();
    const card = container.querySelector('section[aria-labelledby]');
    expect(card).not.toBeNull();
    const line = document.getElementById(card?.getAttribute('aria-describedby') ?? '');
    expect(line).toHaveTextContent(/You use this one account on OrganiseYou.*not only in Acme\./);
    expect(screen.getByRole('heading', { name: 'Your account' })).toBeInTheDocument();
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes('profile.card.one_account')),
    ).toBe(true);
  });

  it('can be reworded, as any text', async () => {
    await renderProfile(
      <Profile
        texts={{ en: { 'profile.card.one_account': 'Acme uses your one account everywhere.' } }}
      />,
    );
    await loaded();
    expect(screen.getByText('Acme uses your one account everywhere.')).toBeInTheDocument();
  });
});

describe('3. while GET /rest/me loads', () => {
  it('draws no field, says Loading after half a second and not before, and the card is aria-busy', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', () => new Promise(() => undefined) as never);
    const { container } = await renderProfile(<Profile />, { organisation });
    const card = container.querySelector('section[aria-labelledby]');
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Loading…')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.queryByText('Loading…')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });
});

describe('4. a failed load', () => {
  it.each([
    [
      'a network failure',
      () => {
        throw new TypeError('Failed to fetch');
      },
      /can't be reached right now/,
    ],
    [
      'a 500',
      () => ({ status: 500, body: { error: 'server_error', message: 'SQLSTATE' } }),
      /Something went wrong at OrganiseYou/,
    ],
  ])(
    '%s shows its text with Try again, which reads GET /rest/me once more',
    async (_name, answer, text) => {
      const organisation = new Organisation();
      organisation.answerOnce('GET /rest/me', answer);
      await renderProfile(<Profile />, { organisation });
      const box = await refusal();
      expect(box).toHaveTextContent(text);
      expect(box).not.toHaveTextContent('SQLSTATE');
      expect(screen.queryByRole('textbox')).toBeNull();
      const before = organisation.callsTo('GET /rest/me').length;
      await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
      await loaded();
      expect(organisation.callsTo('GET /rest/me')).toHaveLength(before + 1);
    },
  );
});

describe('5. a token that is not a person', () => {
  it('shows the setup text and no sections', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const organisation = new Organisation();
    organisation.answer('GET /rest/me', {
      status: 403,
      body: interaction('profile-machine-refused').response.body,
    });
    await renderProfile(<Profile />, { organisation });
    const box = await refusal();
    expect(box).toHaveTextContent(
      "Your account can't be changed from this site: it is not set up for that.",
    );
    expect(screen.queryByRole('heading', { name: 'Name and language' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(warn.mock.calls.some((call) => String(call[0]).includes('user token is needed'))).toBe(
      true,
    );
  });
});

describe('6. a token without rest:write', () => {
  it('shows the values as text, no Change or Save, and says why', async () => {
    await renderProfile(<Profile />, {
      organisation: new Organisation({ scopes: ['rest:read'], name: 'Eve Example', locale: 'nl' }),
    });
    await loaded();
    expect(noticeText()).toContain('This site can show your account but not change it.');
    expect(screen.getByText('Eve Example')).toBeInTheDocument();
    expect(screen.getByText('Nederlands')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Password' })).toBeNull();
  });
});

describe('7. deleting the account', () => {
  it('is offered nowhere', async () => {
    await renderProfile(<Profile />);
    await loaded();
    expect(screen.queryByText(/delete/i)).toBeNull();
    expect(within(document.body).queryByRole('button', { name: /delete|remove/i })).toBeNull();
  });
});

describe('the card when nobody is signed in', () => {
  it('says so, without a form', async () => {
    const organisation = new Organisation();
    const { makeClient } = await import('./support/render.js');
    await renderProfile(<Profile />, { organisation, client: makeClient(organisation) });
    await waitFor(() => {
      expect(
        screen.getByText('You are signed out. Sign in to change your account.'),
      ).toBeInTheDocument();
    });
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(0);
  });
});
