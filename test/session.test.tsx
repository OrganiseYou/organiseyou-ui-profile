import { MemoryTokenStore, StoredSession } from '@organiseyou/sdk';
import { LoginGate } from '@organiseyou/ui-login';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { Profile, useProfile } from '../src/index.js';
import { EVE, Organisation, PASSWORD } from './support/organisation.js';
import { loaded, makeClient, renderProfile, signedInClient } from './support/render.js';

// The card inside the gate of @organiseyou/ui-login, and what it does when the session comes and goes.

describe('inside LoginGate', () => {
  it('shows the card to a signed-in person and reads the person once', async () => {
    const organisation = new Organisation();
    await renderProfile(
      <LoginGate fallback={<p>The login</p>}>
        <Profile />
      </LoginGate>,
      { organisation },
    );
    await loaded();
    expect(screen.queryByText('The login')).toBeNull();
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(1);
  });

  it('gives way to the fallback when another session changed the password', async () => {
    const person = userEvent.setup();
    const organisation = new Organisation();
    const mine = await signedInClient(organisation);
    const other = await signedInClient(organisation);
    await renderProfile(
      <LoginGate fallback={<p>The login</p>}>
        <Profile />
      </LoginGate>,
      { organisation, client: mine },
    );
    await loaded();
    // Here the password is changed by the other session, which keeps its own
    await other.account.changePassword({
      currentPassword: PASSWORD,
      newPassword: 'exchange-newer-password-1',
    });
    await person.type(screen.getByRole('textbox', { name: /^Name/ }), ' Jr');
    await person.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('The login');
    expect(mine.session.state).toMatchObject({ status: 'signedOut', reason: 'sessionEnded' });
    // No refusal is left behind in the card: the session is the gate's
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('without a gate', () => {
  it('starts from a stored session and reads the token store itself', async () => {
    const organisation = new Organisation();
    // A session that an earlier page kept: the refresh token is there, the access token is not
    const store = new MemoryTokenStore();
    const seed = await signedInClient(organisation);
    await seed.session.restore();
    await store.save(
      new StoredSession({
        accessToken: '',
        expiresAt: new Date(0),
        refreshToken: 'oyr_test_r1',
        scope: 'rest:read rest:write',
        user: EVE,
      }),
    );
    const client = makeClient(organisation, store);
    await renderProfile(<Profile />, { organisation, client });
    await loaded();
    expect(screen.getByRole('textbox', { name: /^Name/ })).toHaveValue('Eve Example');
  });

  it('says so when the session ends while the card is on the page', async () => {
    const organisation = new Organisation();
    const client = await signedInClient(organisation);
    await renderProfile(<Profile />, { organisation, client });
    await loaded();
    await act(async () => {
      await client.auth.signOut();
    });
    await screen.findByText('You are signed out. Sign in to change your account.');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('reads the person again when somebody signs in', async () => {
    const organisation = new Organisation();
    const client = makeClient(organisation);
    await renderProfile(<Profile />, { organisation, client });
    await screen.findByText('You are signed out. Sign in to change your account.');
    await act(async () => {
      await client.auth.signIn({ identifier: EVE.email, password: PASSWORD });
    });
    await loaded();
  });
});

describe('React draws twice (StrictMode)', () => {
  it('reads the person once', async () => {
    const organisation = new Organisation();
    await renderProfile(<Profile />, { organisation, strict: true });
    await loaded();
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(1);
  });

  it('a card that is taken off the page and put back reads the person again', async () => {
    const organisation = new Organisation();
    const client = await signedInClient(organisation);
    const first = await renderProfile(<Profile />, { organisation, client });
    await loaded();
    first.unmount();
    // Let the store let go of what it held
    await new Promise((resolve) => setTimeout(resolve, 10));
    await renderProfile(<Profile />, { organisation, client });
    await loaded();
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(2);
  });

  it('two cards of one client share one read and one lock', async () => {
    const organisation = new Organisation();
    function Status() {
      return <p data-testid="s">{useProfile().status}</p>;
    }
    await renderProfile(
      <StrictMode>
        <Status />
        <Profile />
      </StrictMode>,
      { organisation },
    );
    await loaded();
    await waitFor(() => {
      expect(screen.getByTestId('s')).toHaveTextContent('ready');
    });
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(1);
  });
});
