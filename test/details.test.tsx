import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Profile } from '../src/index.js';
import { Organisation } from './support/organisation.js';
import { loaded, noticeText, refusal, renderProfile } from './support/render.js';

// ux-profile.md section 9, criteria 8 to 13: name and language.

const form = () => screen.getByRole('button', { name: 'Save' }).closest('form') as HTMLFormElement;
const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: /^Name/ });
const language = () => screen.getByLabelText<HTMLSelectElement>('Language');

describe('8. the language menu', () => {
  it('lists exactly the seven languages, each by its own name with its own lang, in the server order', async () => {
    await renderProfile(<Profile />, { organisation: new Organisation({ locale: 'nl' }) });
    await loaded();
    const options = within(language()).getAllByRole('option');
    expect(
      options.map((option) => [
        option.getAttribute('value'),
        option.textContent,
        option.getAttribute('lang'),
      ]),
    ).toEqual([
      ['en', 'English', 'en'],
      ['nl', 'Nederlands', 'nl'],
      ['de', 'Deutsch', 'de'],
      ['fr', 'Français', 'fr'],
      ['es', 'Español', 'es'],
      ['it', 'Italiano', 'it'],
      ['pt', 'Português', 'pt'],
    ]);
    expect(language().value).toBe('nl');
    expect(
      screen.getByText('OrganiseYou writes to you and shows its screens in this language.'),
    ).toBeInTheDocument();
  });
});

describe('9. an account without a language', () => {
  it('shows "Not chosen", and a new name is saved without one', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />, {
      organisation: new Organisation({ locale: null }),
    });
    await loaded();
    expect(within(language()).getAllByRole('option')).toHaveLength(8);
    expect(language().value).toBe('');
    expect(within(language()).getByRole('option', { name: 'Not chosen' })).toBeInTheDocument();
    await user.clear(nameField());
    await user.type(nameField(), 'Eve Adams');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(noticeText()).toContain('Saved.');
    });
    expect(organisation.callsTo('PATCH /rest/me').map((call) => call.body)).toEqual([
      { name: 'Eve Adams' },
    ]);
  });

  it('takes "Not chosen" out of the menu once a language is saved', async () => {
    const user = userEvent.setup();
    await renderProfile(<Profile />, { organisation: new Organisation({ locale: null }) });
    await loaded();
    await user.selectOptions(language(), 'fr');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(within(language()).queryByRole('option', { name: 'Not chosen' })).toBeNull();
    });
    expect(within(language()).getAllByRole('option')).toHaveLength(7);
  });
});

describe('10. a changed name', () => {
  it('sends one PATCH with only the name, announces Saved, and the session follows', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { organisation, client } = await renderProfile(<Profile onSaved={onSaved} />, {
      organisation: new Organisation({ locale: 'nl' }),
    });
    await loaded();
    await user.clear(nameField());
    await user.type(nameField(), '  Eve Adams ');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(noticeText()).toContain('Saved.');
    });
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(1);
    expect(organisation.callsTo('PATCH /rest/me')[0]?.body).toEqual({ name: 'Eve Adams' });
    expect(client.session.state.status === 'signedIn' && client.session.state.user.name).toBe(
      'Eve Adams',
    );
    expect(nameField().value).toBe('Eve Adams');
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0]?.[0]).toBe('details');
    expect(onSaved.mock.calls[0]?.[1]).toMatchObject({ name: 'Eve Adams', locale: 'nl' });
  });

  it('sends only the language when only the language changed, and Enter in a field submits', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />, {
      organisation: new Organisation({ locale: 'nl' }),
    });
    await loaded();
    await user.selectOptions(language(), 'it');
    await user.type(nameField(), '{Enter}');
    await waitFor(() => {
      expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(1);
    });
    expect(organisation.callsTo('PATCH /rest/me')[0]?.body).toEqual({ locale: 'it' });
  });
});

describe('11. nothing changed', () => {
  it('sends nothing and says so', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />, {
      organisation: new Organisation({ locale: 'nl' }),
    });
    await loaded();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(noticeText()).toContain('Nothing changed, so nothing was saved.');
    });
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(0);
  });
});

describe('12. a name that cannot be saved', () => {
  it('an empty name sends nothing and shows its text under Name', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    await user.clear(nameField());
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Enter your name.')).length).toBeGreaterThan(0);
    expect(nameField()).toHaveAttribute('aria-invalid', 'true');
    expect(nameField()).toHaveFocus();
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(0);
  });

  it('a name of 256 characters sends nothing and shows its text', async () => {
    const user = userEvent.setup();
    const { organisation } = await renderProfile(<Profile />);
    await loaded();
    // The input stops at 255 characters when a person types; a script (or an older browser) may not
    const field = nameField();
    field.removeAttribute('maxlength');
    await user.clear(field);
    await user.click(field);
    await user.paste('x'.repeat(256));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Use at most 255 characters.')).length).toBeGreaterThan(0);
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(0);
  });

  it('a name the server refuses shows its own text under Name', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'The name field is required.',
        errors: { name: ['The name field is required.'] },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await user.type(nameField(), ' Jr');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      (await screen.findAllByText('Check your name: use 1 to 255 characters.')).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText('The name field is required.')).toBeNull();
  });

  it('a language the server refuses shows its own text under Language', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', {
      status: 422,
      body: {
        error: 'validation_failed',
        message: 'The selected locale is invalid.',
        errors: { locale: ['The selected locale is invalid.'] },
      },
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await user.selectOptions(language(), 'de');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      (await screen.findAllByText('Choose one of the languages in the list.')).length,
    ).toBeGreaterThan(0);
    expect(language()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('13. a saved language', () => {
  it('redraws the card in that language when the provider has no locale, with focus on Save', async () => {
    const user = userEvent.setup();
    const onLocaleSaved = vi.fn();
    const { container } = await renderProfile(<Profile onLocaleSaved={onLocaleSaved} />, {
      noLocale: true,
      organisation: new Organisation({ locale: 'en' }),
    });
    await loaded();
    const save = screen.getByRole('button', { name: 'Save' });
    await user.selectOptions(language(), 'de');
    await user.click(save);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Ihr OrganiseYou-Konto' })).toBeInTheDocument();
    });
    expect(container.querySelector('section[aria-labelledby]')).toHaveAttribute('lang', 'de');
    expect(screen.getByRole('button', { name: 'Speichern' })).toHaveFocus();
    expect(noticeText()).toContain('Gespeichert.');
    expect(onLocaleSaved).toHaveBeenCalledTimes(1);
    expect(onLocaleSaved).toHaveBeenCalledWith('de');
  });

  it('leaves the texts alone when the provider has a locale, and calls onLocaleSaved once', async () => {
    const user = userEvent.setup();
    const onLocaleSaved = vi.fn();
    await renderProfile(<Profile onLocaleSaved={onLocaleSaved} />, {
      organisation: new Organisation({ locale: 'en' }),
    });
    await loaded();
    await user.selectOptions(language(), 'de');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(onLocaleSaved).toHaveBeenCalledWith('de');
    });
    expect(onLocaleSaved).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeInTheDocument();
    expect(noticeText()).toContain('Saved.');
    expect(form()).toBeInTheDocument();
  });
});

describe('a double press', () => {
  it('sends one request', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    let release: (() => void) | undefined;
    organisation.answer(
      'PATCH /rest/me',
      () =>
        new Promise((resolve) => {
          release = () => {
            resolve({
              status: 200,
              body: {
                user: { id: 'usr_3', name: 'Eve B', email: 'eve@example.test', locale: null },
              },
            });
          };
        }),
    );
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await user.type(nameField(), 'B');
    const save = screen.getByRole('button', { name: 'Save' });
    await user.click(save);
    await user.click(screen.getByRole('button', { name: 'Saving…' }));
    await user.click(screen.getByRole('button', { name: 'Saving…' }));
    release?.();
    await waitFor(() => {
      expect(noticeText()).toContain('Saved.');
    });
    expect(organisation.callsTo('PATCH /rest/me')).toHaveLength(1);
  });
});

describe('a network failure while saving', () => {
  it('shows its text in the section box and keeps the values', async () => {
    const user = userEvent.setup();
    const organisation = new Organisation();
    organisation.answer('PATCH /rest/me', () => {
      throw new TypeError('Failed to fetch');
    });
    await renderProfile(<Profile />, { organisation });
    await loaded();
    await user.type(nameField(), ' Jr');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await refusal()).toHaveTextContent("OrganiseYou can't be reached right now.");
    expect(nameField().value).toBe('Eve Example Jr');
  });
});
