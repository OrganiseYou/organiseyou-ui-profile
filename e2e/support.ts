import { expect, type Locator, type Page } from '@playwright/test';

export const FAKE = 'http://localhost:4032';

export const SCHEMES = ['light', 'dark'] as const;
export const WIDTHS = [320, 1280] as const;

/** The demo account of the fake server (`scripts/fake-server.mjs`), which makes its password when it starts. */
export async function demoAccount(page: Page): Promise<{ email: string; password: string }> {
  const answer = await page.request.get(`${FAKE}/__demo`);
  expect(answer.ok()).toBe(true);
  return (await answer.json()) as { email: string; password: string };
}

/** Asks the fake server for something (`__refuse?what=limited`); every switch answers `{ ok: true }`. */
export async function server(page: Page, path: string): Promise<void> {
  expect((await page.request.get(`${FAKE}/${path}`)).ok()).toBe(true);
}

/** Back to where a test starts. */
export async function reset(page: Page): Promise<void> {
  await server(page, '__reset');
  await server(page, '__password?has=true');
  await server(page, '__scopes?list=rest:read rest:write');
}

/** What the fake server has for the demo person now. */
export async function state(
  page: Page,
): Promise<{ name: string; email: string; locale: string | null; pending: unknown }> {
  const answer = await page.request.get(`${FAKE}/__state`);
  return (await answer.json()) as {
    name: string;
    email: string;
    locale: string | null;
    pending: unknown;
  };
}

/** What the fake server was asked for since the last reset (no password is ever in it). */
export async function calls(
  page: Page,
): Promise<{ method: string; path: string; body: unknown }[]> {
  const answer = await page.request.get(`${FAKE}/__calls`);
  return (await answer.json()) as { method: string; path: string; body: unknown }[];
}

export function signInButton(page: Page): Locator {
  return page.getByRole('button', { name: 'Sign in', exact: true });
}

/** Signs in on the gate of the example page. */
export async function signIn(page: Page): Promise<void> {
  const account = await demoAccount(page);
  // By the attributes a password manager reads, so that the sign-in works in any language of the page (`?lang=de`)
  await page.locator('input[autocomplete="username"]').fill(account.email);
  const password = page.locator('input[autocomplete="current-password"]');
  await password.fill(account.password);
  await password.press('Enter');
}

export const card = (page: Page): Locator => page.locator('section[aria-describedby]').first();
export const nameField = (page: Page): Locator => page.getByRole('textbox', { name: /^Name/ });
export const languageField = (page: Page): Locator => page.getByLabel('Language', { exact: true });
export const refusalBox = (page: Page): Locator => page.locator('[data-kind="refusal"]');
export const noticeBox = (page: Page): Locator => page.locator('[data-kind="notice"]');

/** Opens the example, signs in, and waits for the card to have its sections (or its reason for not having them). */
export async function openCard(page: Page, query = ''): Promise<void> {
  await page.goto(`/${query}`);
  await signIn(page);
  await expect(card(page)).toBeVisible();
  await expect(card(page)).not.toHaveAttribute('aria-busy', 'true');
}

/** Opens the email form and asks for a new address with the current password. */
export async function askForAddress(page: Page, address: string, password?: string): Promise<void> {
  const account = await demoAccount(page);
  await page.getByRole('button', { name: 'Change email address' }).click();
  await page.getByRole('textbox', { name: /^New email address/ }).fill(address);
  await page.getByLabel(/^Current password/).fill(password ?? account.password);
  await page.getByRole('button', { name: 'Send link' }).click();
}

/** The person comes back to the tab. */
export async function comeBack(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
