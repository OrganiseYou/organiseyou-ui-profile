import { describe, expect, it } from 'vitest';
import { interaction, Organisation, PASSWORD } from './support/organisation.js';
import { signedInClient } from './support/render.js';

// The fake organisation that the other tests run on answers as the recorded interactions do. If a newer conformance set
// changes what the server says, this is where the difference shows first.

describe('the fake organisation and the recordings', () => {
  it('answers the recorded update with the recorded body', async () => {
    const organisation = new Organisation({ name: 'Eve Example', locale: null });
    const client = await signedInClient(organisation);
    const user = await client.account.update({ name: 'Eve Adams', locale: 'nl' });
    expect(user).toEqual(
      (interaction('profile-update-ok').response.body as { user: unknown }).user,
    );
    expect(organisation.callsTo('PATCH /rest/me')[0]?.body).toEqual(
      interaction('profile-update-ok').request.body,
    );
  });

  it('answers the recorded refusals with the same errors', async () => {
    const organisation = new Organisation();
    const client = await signedInClient(organisation);
    await expect(client.account.update({ name: '', locale: 'sv' })).rejects.toMatchObject({
      status: 422,
      code: 'validation_failed',
      fieldErrors: { name: expect.any(Array) as unknown, locale: expect.any(Array) as unknown },
    });
    await expect(
      client.account.changePassword({
        currentPassword: 'exchange-wrong-password',
        newPassword: 'exchange-password-1',
      }),
    ).rejects.toMatchObject({
      status: 422,
      fieldErrors: { current_password: expect.any(Array) as unknown },
    });
    await expect(
      client.account.requestEmailChange({ email: 'eve-at-example', currentPassword: PASSWORD }),
    ).rejects.toMatchObject({
      status: 422,
      fieldErrors: { email: expect.any(Array) as unknown },
    });
    const none = new Organisation({ hasPassword: false });
    const other = await signedInClient(none);
    await expect(
      other.account.changePassword({ currentPassword: PASSWORD, newPassword: 'another-password' }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'no_password',
    });
  });

  it('answers the recorded cancel, also when nothing waits', async () => {
    const client = await signedInClient(new Organisation());
    await expect(client.account.cancelEmailChange()).resolves.toBeUndefined();
  });

  it('shows the change that waits as the recording does', async () => {
    const recorded = (
      interaction('me-email-pending').response.body as { user: { pending_email: object } }
    ).user.pending_email;
    const client = await signedInClient(
      new Organisation({
        pending: { email: 'eve.new@example.test', expires_at: '2026-01-01T11:00:00.000000Z' },
      }),
    );
    const me = await client.account.get();
    expect(me.user.pending_email).toEqual(recorded);
  });
});
