import { expect, test, type Page } from '@playwright/test';
import { nameField, noticeBox, openCard, reset, server } from './support.js';

// ux-profile.md criterion 50: with `prefers-reduced-motion`, no spinner turns and no form animates open.

/**
 * Waits until the slow save is over. The fake server applies it when its delay has passed, so a test that ends before
 * that lets the save land in the next test, after that test's reset.
 */
async function expectSaved(page: Page): Promise<void> {
  await expect(noticeBox(page).filter({ hasText: 'Saved.' })).toBeVisible();
}

/** How many animations are running on the page now. */
function running(page: Page): Promise<number> {
  return page.evaluate(
    () => document.getAnimations().filter((animation) => animation.playState === 'running').length,
  );
}

/**
 * How many things are moving: keyframe animations, and transitions of anything but a colour. A link that eases to its hover
 * colour in 125 ms is not a form that animates.
 */
function moving(page: Page): Promise<number> {
  const colours = [
    'color',
    'background-color',
    'border-color',
    'outline-color',
    'box-shadow',
    'fill',
    'stroke',
    'text-decoration-color',
  ];
  return page.evaluate(
    (ignored) =>
      document.getAnimations().filter((animation) => {
        if (animation.playState !== 'running') return false;
        const property = (animation as CSSTransition).transitionProperty;
        return !(animation instanceof CSSTransition) || !ignored.includes(property);
      }).length,
    colours,
  );
}

test.beforeEach(async ({ page }) => {
  await reset(page);
});

test.describe('with prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the spinner of a busy Save stands still, and its text says what happens', async ({
    page,
  }) => {
    await openCard(page);
    await server(page, '__slow?ms=1500');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible();
    expect(await running(page)).toBe(0);
    await expectSaved(page);
  });

  test('a form that opens animates nothing', async ({ page }) => {
    await openCard(page);
    await page.getByRole('button', { name: 'Change email address' }).click();
    await expect(page.getByRole('textbox', { name: /^New email address/ })).toBeFocused();
    expect(await moving(page)).toBe(0);
    await page.getByRole('button', { name: 'Keep current address' }).click();
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByLabel(/^Current password/)).toBeFocused();
    expect(await moving(page)).toBe(0);
  });
});

test.describe('without it', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the same spinner turns', async ({ page }) => {
    await openCard(page);
    await server(page, '__slow?ms=1500');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saving…' })).toBeVisible();
    expect(await running(page)).toBeGreaterThan(0);
    await expectSaved(page);
  });
});
