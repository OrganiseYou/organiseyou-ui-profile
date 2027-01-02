import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import {
  askForAddress,
  nameField,
  openCard,
  refusalBox,
  reset,
  SCHEMES,
  server,
  WIDTHS,
} from './support.js';

// ux-profile.md criteria 49 and 51: axe, with colour contrast, in light and dark, at the width of a small phone and of a
// desktop; and no sideways scroll, also with a long address in a box.

async function violations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations.map((violation) => `${violation.id}: ${violation.help}`);
}

/** How far the page is wider than the window. */
function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

for (const scheme of SCHEMES) {
  for (const width of WIDTHS) {
    test.describe(`${scheme}, ${String(width)} px`, () => {
      test.use({ colorScheme: scheme, viewport: { width, height: 900 } });

      test.beforeEach(async ({ page }) => {
        await reset(page);
      });

      test('axe finds no violation closed, with the email form open and with the password form open', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}`);
        expect(await violations(page)).toEqual([]);
        await page.getByRole('button', { name: 'Change email address' }).click();
        await expect(page.getByRole('textbox', { name: /^New email address/ })).toBeFocused();
        expect(await violations(page)).toEqual([]);
        await page.getByRole('button', { name: 'Send link' }).click();
        await expect(page.getByText('Enter the new email address.').first()).toBeVisible();
        expect(await violations(page)).toEqual([]);
        await page.getByRole('button', { name: 'Keep current address' }).click();
        await page.getByRole('button', { name: 'Change password' }).click();
        await expect(page.getByLabel(/^Current password/)).toBeFocused();
        expect(await violations(page)).toEqual([]);
        await page.getByRole('button', { name: 'Save new password' }).click();
        await expect(page.getByText('Enter your current password.').first()).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
      });

      test('axe finds no violation sent, waiting and cancelled, and a long address wraps inside its box', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}`);
        const long = `${'a'.repeat(48)}@${'b'.repeat(8)}.example.test`;
        await askForAddress(page, long);
        await expect(page.getByText('Check your new mailbox')).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        await page.reload();
        await expect(page.getByText(`A change to ${long} is waiting.`)).toBeVisible();
        expect(await violations(page)).toEqual([]);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
        const box = await page
          .locator('[data-kind="notice"]', { hasText: 'is waiting' })
          .boundingBox();
        expect(box).not.toBeNull();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
        await page.getByRole('button', { name: 'Cancel the change' }).click();
        await expect(page.getByText('The change is cancelled.').first()).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });

      test('axe finds no violation read-only, refused and without a password', async ({ page }) => {
        await openCard(page, `?scheme=${scheme}`);
        await server(page, '__refuse?what=logged-in-as');
        await nameField(page).fill('Mira Jansen');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(refusalBox(page)).toBeVisible();
        expect(await violations(page)).toEqual([]);

        await server(page, '__scopes?list=rest:read');
        await page.reload();
        await expect(
          page.getByText('This site can show your account but not change it.'),
        ).toBeVisible();
        expect(await violations(page)).toEqual([]);

        await server(page, '__scopes?list=rest:read rest:write');
        await server(page, '__password?has=false');
        await page.reload();
        await expect(page.getByText(/You sign in with Google or Microsoft/).first()).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });

      test('axe finds no violation in another language and with a refusal of the server', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}&lang=de`);
        await expect(page.getByRole('heading', { name: 'Ihr OrganiseYou-Konto' })).toBeVisible();
        expect(await violations(page)).toEqual([]);
        await server(page, '__refuse?what=failing');
        await nameField(page).fill('Mira Jansen');
        await page.getByRole('button', { name: 'Speichern' }).click();
        await expect(refusalBox(page)).toBeVisible();
        expect(await violations(page)).toEqual([]);
      });
    });
  }
}
