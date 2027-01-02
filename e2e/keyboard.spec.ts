import { expect, test, type Locator, type Page } from '@playwright/test';
import { demoAccount, nameField, noticeBox, openCard, reset, SCHEMES, WIDTHS } from './support.js';

// ux-profile.md criterion 47: the whole card is usable with the keyboard alone, in the Tab orders of 5.1, with a visible
// focus ring in light and dark mode.

/**
 * How the focused element and the boxes around it are drawn (an input is drawn by its box, a button by itself): the
 * outline, the shadow and the colours of the border and the background.
 */
function look(locator: Locator): Promise<string> {
  return locator.evaluate((start) => {
    const parts: string[] = [];
    let element = start as HTMLElement | null;
    for (let depth = 0; depth < 4 && element !== null; depth++, element = element.parentElement) {
      const style = getComputedStyle(element);
      parts.push(
        [
          style.outlineStyle,
          style.outlineWidth,
          style.outlineColor,
          style.boxShadow,
          style.borderColor,
          style.backgroundColor,
        ].join('|'),
      );
    }
    return parts.join(' / ');
  });
}

/** A focus indicator: the element looks different focused (by the keyboard) and not focused. */
async function showsFocus(page: Page, locator: Locator): Promise<boolean> {
  // Astryx's controls ease their colours: let the change finish before it is read
  await page.waitForTimeout(400);
  const focused = await look(locator);
  await locator.evaluate((element) => {
    (element as HTMLElement).blur();
  });
  await page.waitForTimeout(400);
  const blurred = await look(locator);
  await locator.focus();
  return focused !== blurred;
}

/** The accessible name of what has focus: the field's name, or the button's words. */
async function focusedName(page: Page): Promise<string> {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    return element?.getAttribute('name') ?? element?.textContent?.trim() ?? '';
  });
}

for (const scheme of SCHEMES) {
  for (const width of WIDTHS) {
    test.describe(`${scheme}, ${String(width)} px`, () => {
      test.use({ colorScheme: scheme, viewport: { width, height: 900 } });

      test.beforeEach(async ({ page }) => {
        await reset(page);
      });

      test('Tab goes through the card in the order of the design, and every stop shows where it is', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}&footer=1`);
        await nameField(page).focus();
        const stops: Locator[] = [
          nameField(page),
          page.getByLabel('Language', { exact: true }),
          page.getByRole('button', { name: 'Save', exact: true }),
          page.getByRole('button', { name: 'Change email address' }),
          page.getByRole('button', { name: 'Change password' }),
          page.getByRole('link', { name: 'Privacy' }),
        ];
        for (const [index, stop] of stops.entries()) {
          if (index > 0) await page.keyboard.press('Tab');
          await expect(stop).toBeFocused();
          expect(await showsFocus(page, stop), `stop ${String(index)}`).toBe(true);
        }
      });

      test('the email form, by keyboard alone: open, fill, send, and the mailbox box takes focus', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}`);
        const account = await demoAccount(page);
        await page.getByRole('button', { name: 'Change email address' }).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('textbox', { name: /^New email address/ })).toBeFocused();
        await page.keyboard.type('mira.jansen@example.test');
        const order: string[] = [];
        for (let step = 0; step < 5; step += 1) {
          await page.keyboard.press('Tab');
          order.push(await focusedName(page));
          if (step === 0) await page.keyboard.type(account.password);
        }
        expect(order).toEqual([
          'current-password',
          'Show password',
          'Send link',
          'Keep current address',
          'Change password',
        ]);
        // Back to the field, and Enter sends that form only
        await page.getByLabel(/^Current password/).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByText('Check your new mailbox')).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Cancel the change' })).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Send the link again' })).toBeFocused();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Enter');
        await expect(noticeBox(page).filter({ hasText: 'The change is cancelled.' })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Change email address' })).toBeFocused();
      });

      test('the password form, by keyboard alone, and the focus goes back to its button', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}`);
        const account = await demoAccount(page);
        await page.getByRole('button', { name: 'Change password' }).focus();
        await page.keyboard.press('Space');
        await expect(page.getByLabel(/^Current password/)).toBeFocused();
        await page.keyboard.type(account.password);
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Show password' }).first()).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.getByLabel(/^New password/)).toBeFocused();
        // The fake server keeps a changed password between tests, so the new one differs from whatever the account has now
        await page.keyboard.type(`${account.password}-kb`);
        await page.keyboard.press('Enter');
        await expect(
          noticeBox(page).filter({ hasText: 'Your password is changed.' }),
        ).toBeVisible();
        await expect(page.getByRole('button', { name: 'Change password' })).toBeFocused();
      });

      test('Show keeps focus when it is pressed, and Escape does nothing in a form', async ({
        page,
      }) => {
        await openCard(page, `?scheme=${scheme}`);
        await page.getByRole('button', { name: 'Change password' }).click();
        await page.getByLabel(/^Current password/).fill('typed-so-far');
        const show = page.getByRole('button', { name: 'Show password' }).first();
        await show.focus();
        await page.keyboard.press('Enter');
        await expect(show).toBeFocused();
        await expect(show).toHaveAttribute('aria-pressed', 'true');
        await page.keyboard.press('Escape');
        await expect(page.getByLabel(/^Current password/)).toHaveValue('typed-so-far');
      });
    });
  }
}
