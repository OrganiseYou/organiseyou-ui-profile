import { MemoryTokenStore, type OrganiseYou, type TokenStore } from '@organiseyou/sdk';
import { createClient, OrganiseYouProvider, type OrganiseYouProviderProps } from '@organiseyou/ui';
import { act, render, screen, waitFor, type RenderResult } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { expect } from 'vitest';
import { BASE_URL, Organisation, PASSWORD, EVE } from './organisation.js';

export {
  BASE_URL,
  CONFIRMED_URL,
  EVE,
  NEW_PASSWORD,
  Organisation,
  PASSWORD,
} from './organisation.js';

/** A client on the fake organisation, with its session in memory unless the test gives a store. */
export function makeClient(
  organisation: Organisation,
  tokenStore: TokenStore = new MemoryTokenStore(),
): OrganiseYou {
  return createClient({ baseUrl: BASE_URL, fetch: organisation.fetch, tokenStore });
}

/** A client that is signed in as the person of the recorded profile interactions. */
export async function signedInClient(organisation: Organisation): Promise<OrganiseYou> {
  const client = makeClient(organisation);
  await client.auth.signIn({ identifier: EVE.email, password: PASSWORD });
  return client;
}

export interface RenderOptions extends Partial<
  Omit<OrganiseYouProviderProps, 'children' | 'client'>
> {
  client?: OrganiseYou;
  organisation?: Organisation;
  strict?: boolean;
  /** Leave the language to the provider's own choice instead of English. */
  noLocale?: boolean;
}

/**
 * Draws `ui` in an `OrganiseYouProvider` in English, for a person who is signed in on a fake organisation. Waits for
 * the sign-in, not for the card.
 */
export async function renderProfile(ui: ReactElement, options: RenderOptions = {}) {
  const organisation = options.organisation ?? new Organisation();
  const client = options.client ?? (await signedInClient(organisation));
  const { strict, noLocale, ...rest } = options;
  const provider: Partial<Omit<OrganiseYouProviderProps, 'children' | 'client'>> = { ...rest };
  delete (provider as { client?: unknown }).client;
  delete (provider as { organisation?: unknown }).organisation;
  const tree = (
    <OrganiseYouProvider
      client={client}
      {...(noLocale === true ? {} : { locale: 'en' })}
      {...provider}
    >
      {ui}
    </OrganiseYouProvider>
  );
  const result: RenderResult = render(strict === true ? <StrictMode>{tree}</StrictMode> : tree);
  return { ...result, client, organisation };
}

/** Waits until the card has its sections (`GET /rest/me` has answered). */
export async function loaded(): Promise<void> {
  await screen.findByRole('heading', { name: 'Name and language' });
}

/** Lets the promises and effects that are already waiting run. */
export async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

/** The refusal box (`role="alert"`). Astryx has live regions of its own, so the box is found by what the package marks it with. */
export function refusalBox(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-kind="refusal"]');
}

/** Waits for the refusal box. */
export async function refusal(): Promise<HTMLElement> {
  await waitFor(() => {
    expect(refusalBox()).not.toBeNull();
  });
  return refusalBox() as HTMLElement;
}

/** The notice boxes (`role="status"`) on the card. */
export function notices(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-kind="notice"]')];
}

/** The text of every notice on the card, joined. */
export function noticeText(): string {
  return notices()
    .map((box) => box.textContent)
    .join(' ');
}
