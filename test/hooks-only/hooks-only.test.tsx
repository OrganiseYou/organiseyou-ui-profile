import { MemoryTokenStore } from '@organiseyou/sdk';
import { ClientProvider, createClient, TextProvider } from '@organiseyou/ui/core';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createFakeServer, FAKE_BASE_URL } from '../../fixtures/fake-server.mjs';
import {
  useEmailChange,
  usePasswordChange,
  useProfile,
  useProfileDetails,
} from '../../src/hooks/index.js';

// `@organiseyou/ui-profile/hooks` loads without Astryx. This project aliases every `@astryxdesign/*` import to a module
// that throws when it is loaded. What is imported here is the hooks' source and `@organiseyou/ui/core` only, so it
// passes only if neither reaches Astryx or the controls of `@organiseyou/ui`.

async function organisation() {
  const server = createFakeServer();
  const client = createClient({
    baseUrl: FAKE_BASE_URL,
    fetch: server.fetch,
    tokenStore: new MemoryTokenStore(),
  });
  await client.auth.signIn({ identifier: server.email, password: server.password });
  return { server, client };
}

function OwnProfile() {
  const profile = useProfile();
  const details = useProfileDetails();
  const password = usePasswordChange();
  const email = useEmailChange();
  return (
    <div>
      <p data-testid="status">{profile.status}</p>
      <p data-testid="name">{profile.user?.name}</p>
      <p data-testid="details">{details.status}</p>
      <p data-testid="password">{password.status}</p>
      <p data-testid="email">{email.status}</p>
      <p data-testid="code">{password.fieldErrors.currentPassword?.code}</p>
      <button
        type="button"
        onClick={() => {
          void details.save({ name: 'Mira Jansen' });
        }}
      >
        rename
      </button>
      <button
        type="button"
        onClick={() => {
          void password.save({
            currentPassword: 'wrong-password',
            newPassword: 'a-new-password-1',
          });
        }}
      >
        password
      </button>
      <button
        type="button"
        onClick={() => {
          void email.request({
            email: 'mira.jansen@example.test',
            currentPassword: 'wrong-password',
          });
        }}
      >
        email
      </button>
    </div>
  );
}

describe('the hooks without Astryx', () => {
  it('give the person, save, and refuse, as data', async () => {
    const { client, server } = await organisation();
    const user = userEvent.setup();
    render(
      <ClientProvider client={client}>
        <TextProvider locale="nl">
          <OwnProfile />
        </TextProvider>
      </ClientProvider>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('ready');
    });
    expect(screen.getByTestId('name')).toHaveTextContent('Mira Member');

    await user.click(screen.getByRole('button', { name: 'rename' }));
    await waitFor(() => {
      expect(screen.getByTestId('details')).toHaveTextContent('saved');
    });
    expect(screen.getByTestId('name')).toHaveTextContent('Mira Jansen');
    expect(server.state()?.name).toBe('Mira Jansen');

    await user.click(screen.getByRole('button', { name: 'password' }));
    await waitFor(() => {
      expect(screen.getByTestId('code')).toHaveTextContent('current_password_wrong');
    });
    await user.click(screen.getByRole('button', { name: 'email' }));
    await waitFor(() => {
      expect(screen.getByTestId('email')).toHaveTextContent('error');
    });
    expect(server.state()?.pending).toBeNull();
  });
});
