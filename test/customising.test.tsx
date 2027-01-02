import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useText } from '@organiseyou/ui/core';
import { Profile, useProfile, useProfileDetails, useProfileText } from '../src/index.js';
import { loaded, renderProfile } from './support/render.js';

// ux-profile.md section 9, criteria 42 to 44, and section 4: what a customer can change.

describe('43. headingLevel', () => {
  it('makes the heading of the card an h3 and those of the sections h4', async () => {
    await renderProfile(<Profile headingLevel={3} />);
    await screen.findByRole('heading', { name: 'Name and language' });
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' }).tagName).toBe('H3');
    for (const name of ['Name and language', 'Email address', 'Password']) {
      expect(screen.getByRole('heading', { name }).tagName).toBe('H4');
    }
  });

  it('is an h2 with h3 sections by default, and never goes below h6', async () => {
    const { unmount } = await renderProfile(<Profile />);
    await loaded();
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' }).tagName).toBe('H2');
    expect(screen.getByRole('heading', { name: 'Password' }).tagName).toBe('H3');
    unmount();
    await renderProfile(<Profile headingLevel={5} />);
    await screen.findByRole('heading', { name: 'Name and language' });
    expect(screen.getByRole('heading', { name: 'Password' }).tagName).toBe('H6');
  });
});

describe('42. show', () => {
  it('hides a section, and the rest stay; it is not access control', async () => {
    const { organisation, client } = await renderProfile(<Profile show={{ password: false }} />);
    await loaded();
    expect(screen.queryByRole('heading', { name: 'Password' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Email address' })).toBeInTheDocument();
    // The server still takes the call of a token with rest:write
    await expect(
      client.account.changePassword({
        currentPassword: 'exchange-password-1',
        newPassword: 'exchange-newer-password-1',
      }),
    ).resolves.toBeUndefined();
    expect(organisation.callsTo('POST /rest/me/password')).toHaveLength(1);
  });

  it('can hide two', async () => {
    await renderProfile(<Profile show={{ details: false, email: false }} />);
    await screen.findByRole('heading', { name: 'Password' });
    expect(screen.queryByRole('heading', { name: 'Name and language' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Email address' })).toBeNull();
    // The line of the one account stays whatever is hidden
    expect(screen.getByText(/You use this one account/)).toBeInTheDocument();
  });
});

describe('the texts', () => {
  it("a text of the card replaces the package's, per language, and no other card is touched", async () => {
    await renderProfile(
      <>
        <Profile texts={{ en: { 'profile.details.title': 'About you' } }} />
        <Profile />
      </>,
    );
    await screen.findByRole('heading', { name: 'About you' });
    await waitFor(() => {
      expect(screen.getAllByRole('heading', { name: 'Name and language' })).toHaveLength(1);
    });
  });

  it('a text of the provider reaches the card too', async () => {
    await renderProfile(<Profile />, {
      texts: { en: { 'profile.card.title': 'Your Acme account' } },
    });
    await screen.findByRole('heading', { name: 'Your Acme account' });
  });

  it('an override in another language is used only in that language', async () => {
    await renderProfile(<Profile texts={{ nl: { 'profile.card.title': 'Je Acme-account' } }} />);
    await loaded();
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeInTheDocument();
  });

  it('the one-account line names OrganiseYou by default and can be reworded (D1420)', async () => {
    await renderProfile(<Profile />);
    await loaded();
    expect(screen.getByRole('heading', { name: /OrganiseYou/ })).toBeInTheDocument();
    expect(screen.getByText(/one account on OrganiseYou/)).toBeInTheDocument();
  });

  it('an empty text is never shown, also when the provider emptied it', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderProfile(<Profile />, { texts: { en: { 'profile.details.submit': '' } } });
    await loaded();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});

describe('footer', () => {
  it("shows the customer's own links at the foot of the card", async () => {
    await renderProfile(<Profile footer={<a href="https://example.test/privacy">Privacy</a>} />);
    await loaded();
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeInTheDocument();
  });
});

describe("44. the hooks, with the customer's own markup", () => {
  function Own() {
    const profile = useProfile();
    const details = useProfileDetails();
    const { t } = useProfileText();
    return (
      <div>
        <p data-testid="status">{profile.status}</p>
        <p data-testid="name">{profile.user?.name}</p>
        <p data-testid="org">{profile.organisationName}</p>
        <p data-testid="title">{t('profile.card.title')}</p>
        <button
          type="button"
          onClick={() => {
            void details.save({ name: '' });
          }}
        >
          empty
        </button>
        <button
          type="button"
          onClick={() => {
            void details.save({ name: 'Eve B' });
          }}
        >
          save
        </button>
        <p data-testid="code">{details.fieldErrors.name?.code ?? details.status}</p>
        <p data-testid="text">{details.fieldErrors.name?.text}</p>
      </div>
    );
  }

  it('give the person, the same refusal codes as the card, and the words in the language in use', async () => {
    const person = userEvent.setup();
    const { organisation } = await renderProfile(<Own />, { locale: 'nl' });
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('ready');
    });
    expect(screen.getByTestId('name')).toHaveTextContent('Eve Example');
    expect(screen.getByTestId('org')).toHaveTextContent('Acme');
    // The language loads when it is needed: wait for it, or the refusal below may be worded in English
    await waitFor(() => {
      expect(screen.getByTestId('title')).toHaveTextContent('Je OrganiseYou-account');
    });
    await person.click(screen.getByRole('button', { name: 'empty' }));
    await waitFor(() => {
      expect(screen.getByTestId('code')).toHaveTextContent('name_required');
    });
    expect(screen.getByTestId('text')).toHaveTextContent('Vul je naam in.');
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(0);

    await person.click(screen.getByRole('button', { name: 'save' }));
    await waitFor(() => {
      expect(screen.getByTestId('code')).toHaveTextContent('saved');
    });
    // The card of the customer's markup follows: the name is the saved one
    expect(screen.getByTestId('name')).toHaveTextContent('Eve B');
  });

  it('share one read of the person however many hooks ask', async () => {
    function Two() {
      useProfile();
      useProfile();
      return <Own />;
    }
    const { organisation } = await renderProfile(<Two />);
    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('ready');
    });
    expect(organisation.callsTo('GET /rest/me')).toHaveLength(1);
  });
});

describe('the language of a refusal', () => {
  it('follows the language in use, also for a refusal that is already on the screen', async () => {
    const person = userEvent.setup();
    function Own() {
      const details = useProfileDetails();
      const { setLocale } = useText();
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              void details.save({ name: '' });
            }}
          >
            empty
          </button>
          <button
            type="button"
            onClick={() => {
              setLocale('nl');
            }}
          >
            dutch
          </button>
          <p data-testid="text">{details.fieldErrors.name?.text}</p>
        </div>
      );
    }
    await renderProfile(<Own />, { noLocale: true });
    await person.click(screen.getByRole('button', { name: 'empty' }));
    await waitFor(() => {
      expect(screen.getByTestId('text')).toHaveTextContent('Enter your name.');
    });
    await person.click(screen.getByRole('button', { name: 'dutch' }));
    await waitFor(() => {
      expect(screen.getByTestId('text')).toHaveTextContent('Vul je naam in.');
    });
  });
});
