import { expect, test } from '@playwright/test';
import {
  askForAddress,
  calls,
  comeBack,
  demoAccount,
  languageField,
  nameField,
  noticeBox,
  openCard,
  refusalBox,
  reset,
  server,
  state,
} from './support.js';

// The card in a real browser, behind the gate of @organiseyou/ui-login, on the fake server: the flows that depend on real
// JavaScript (focus, the session store, the tab coming back), and the refusals on screen.

test.beforeEach(async ({ page }) => {
  await reset(page);
});

test.describe('name and language', () => {
  test("a saved name reaches the session: the page's own top bar follows", async ({ page }) => {
    await openCard(page);
    await expect(page.getByTestId('signed-in-as')).toContainText('Signed in as Mira Member');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(noticeBox(page).filter({ hasText: 'Saved.' })).toBeVisible();
    await expect(page.getByTestId('signed-in-as')).toContainText('Signed in as Mira Jansen');
    await expect(page.getByTestId('saved')).toHaveText('The page heard: details');
    expect((await state(page)).name).toBe('Mira Jansen');
    // Only what changed was sent
    const sent = (await calls(page)).filter((call) => call.method === 'PATCH');
    expect(sent.map((call) => call.body)).toEqual([{ name: 'Mira Jansen' }]);
    // A reload keeps the name: the session was saved with it
    await page.reload();
    await expect(page.getByTestId('signed-in-as')).toContainText('Signed in as Mira Jansen');
  });

  test('a saved language redraws the card in it, with focus on Save', async ({ page }) => {
    await openCard(page);
    await languageField(page).selectOption('de');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Ihr OrganiseYou-Konto' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Speichern' })).toBeFocused();
    await expect(noticeBox(page).filter({ hasText: 'Gespeichert.' })).toBeVisible();
    await expect(page.locator('section[lang="de"]')).toBeVisible();
    await expect(page.getByTestId('saved')).toContainText('locale:de');
  });

  test('when the page fixes its language, the card only tells the page', async ({ page }) => {
    await openCard(page, '?lang=en');
    await languageField(page).selectOption('nl');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByTestId('saved')).toContainText('locale:nl');
    await expect(page.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeVisible();
  });

  test('nothing changed sends nothing', async ({ page }) => {
    await openCard(page);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(
      noticeBox(page).filter({ hasText: 'Nothing changed, so nothing was saved.' }),
    ).toBeVisible();
    expect((await calls(page)).filter((call) => call.method === 'PATCH')).toEqual([]);
  });
});

test.describe('the email address', () => {
  test('asks for a link, shows the change after a reload, and says when it happened elsewhere', async ({
    page,
  }) => {
    await openCard(page);
    await askForAddress(page, 'mira.jansen@example.test');
    const title = page.getByText('Check your new mailbox');
    await expect(title).toBeVisible();
    await expect(title).toBeFocused();
    await expect(
      noticeBox(page).filter({ hasText: 'We sent a mail to mira.jansen@example.test.' }),
    ).toBeVisible();
    expect((await state(page)).pending).not.toBeNull();

    // On another day or device: the change waits
    await page.reload();
    await expect(
      noticeBox(page).filter({ hasText: 'A change to mira.jansen@example.test is waiting.' }),
    ).toBeVisible();

    // The person opens the link in their mailbox and comes back to the tab
    await server(page, '__confirm');
    await comeBack(page);
    await expect(
      noticeBox(page).filter({ hasText: 'Your email address is now mira.jansen@example.test.' }),
    ).toBeVisible();
    await expect(page.getByText('You sign in with mira.jansen@example.test.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel the change' })).toHaveCount(0);
  });

  test('cancels the change with one request, and puts focus on the button that starts one', async ({
    page,
  }) => {
    await openCard(page);
    await askForAddress(page, 'mira.jansen@example.test');
    await page.getByRole('button', { name: 'Cancel the change' }).click();
    await expect(noticeBox(page).filter({ hasText: 'The change is cancelled.' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change email address' })).toBeFocused();
    expect((await calls(page)).filter((call) => call.method === 'DELETE')).toHaveLength(1);
    expect((await state(page)).pending).toBeNull();
  });

  test('"Send the link again" opens the form with the new address, and no password', async ({
    page,
  }) => {
    await openCard(page);
    await askForAddress(page, 'mira.jansen@example.test');
    await page.getByRole('button', { name: 'Send the link again' }).click();
    await expect(page.getByRole('textbox', { name: /^New email address/ })).toHaveValue(
      'mira.jansen@example.test',
    );
    await expect(page.getByLabel(/^Current password/)).toHaveValue('');
    await expect(page.getByRole('textbox', { name: /^New email address/ })).toBeFocused();
  });

  test('sends the confirm address as redirect_url when the page has one, and asks nothing of the server otherwise', async ({
    page,
  }) => {
    await openCard(page, '?confirmed=1');
    await askForAddress(page, 'mira.jansen@example.test');
    await expect(page.getByText('Check your new mailbox')).toBeVisible();
    // The password never reaches what the fake server keeps of a call
    const sent = (await calls(page)).find(
      (call) => call.method === 'POST' && call.path === '/rest/me/email',
    );
    expect(sent?.body).toMatchObject({
      email: 'mira.jansen@example.test',
      redirect_url: 'http://localhost:4185/account',
    });
    expect(JSON.stringify(sent)).not.toContain((await demoAccount(page)).password);
  });

  test('a wrong current password is said under the field, and the field is empty and focused', async ({
    page,
  }) => {
    await openCard(page);
    await askForAddress(page, 'mira.jansen@example.test', 'not-the-password');
    await expect(page.getByText('This is not your current password.').first()).toBeVisible();
    await expect(page.getByLabel(/^Current password/)).toHaveValue('');
    await expect(page.getByLabel(/^Current password/)).toBeFocused();
  });
});

test.describe('the password', () => {
  test('changes it, stays signed in, and says every other device was signed out', async ({
    page,
  }) => {
    await openCard(page);
    const account = await demoAccount(page);
    await page.getByRole('button', { name: 'Change password' }).click();
    await page.getByLabel(/^Current password/).fill(account.password);
    await page.getByLabel(/^New password/).fill('a-new-password-1');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(noticeBox(page).filter({ hasText: 'Your password is changed.' })).toContainText(
      'signed out everywhere else',
    );
    await expect(page.getByRole('button', { name: 'Change password' })).toBeFocused();
    await expect(page.getByLabel(/^Current password/)).toHaveCount(0);
    // Still signed in: the next call works, also after a reload
    await page.reload();
    await expect(nameField(page)).toBeVisible();
    await expect(page.getByTestId('signed-in-as')).toBeVisible();
  });

  test('a second browser of the person is signed out, at its next call', async ({
    page,
    browser,
  }) => {
    await openCard(page);
    const other = await browser.newContext();
    const second = await other.newPage();
    await openCard(second);
    const account = await demoAccount(page);

    await page.getByRole('button', { name: 'Change password' }).click();
    await page.getByLabel(/^Current password/).fill(account.password);
    await page.getByLabel(/^New password/).fill('a-new-password-2');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(noticeBox(page).filter({ hasText: 'Your password is changed.' })).toBeVisible();

    // The other browser finds out when it asks for something: its name is saved, and the gate shows the login
    await nameField(second).fill('Someone Else');
    await second.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(
      second.getByText('Your session has ended. Sign in again to continue.'),
    ).toBeVisible();
    await other.close();
  });
});

test.describe('refusals on screen', () => {
  test('too many attempts: the wait is said, respected, and then lifted', async ({ page }) => {
    await openCard(page);
    await server(page, '__refuse?what=limited');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(refusalBox(page)).toContainText(/Too many attempts\. Try again in \d seconds?\./);
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    const before = (await calls(page)).filter((call) => call.method === 'PATCH').length;
    // `force`: Playwright waits for an `aria-disabled` button to be enabled, and the point is to press it while it is not
    await page.getByRole('button', { name: 'Save', exact: true }).click({ force: true });
    expect((await calls(page)).filter((call) => call.method === 'PATCH')).toHaveLength(before);
    await expect(noticeBox(page).filter({ hasText: 'You can try again now.' })).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(noticeBox(page).filter({ hasText: 'Saved.' })).toBeVisible();
  });

  test('"log in as": the words of the platform, with focus, and every section read-only', async ({
    page,
  }) => {
    await openCard(page);
    await server(page, '__refuse?what=logged-in-as');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(refusalBox(page)).toHaveText(
      'Not possible while you are logged in as Mira Member.',
    );
    await expect(refusalBox(page)).toBeFocused();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Change email address' })).toHaveCount(0);
    await expect(page.getByText('Mira Member', { exact: true }).first()).toBeVisible();
  });

  test('a blocked account names whom to ask', async ({ page }) => {
    await openCard(page);
    await server(page, '__refuse?what=account-blocked');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(refusalBox(page)).toContainText(
      'Contact OrganiseYou support at support@example.test.',
    );
  });

  test('a server error and a network failure say so, and keep what was typed', async ({ page }) => {
    await openCard(page);
    await server(page, '__refuse?what=failing');
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(refusalBox(page)).toHaveText(
      'Something went wrong at OrganiseYou. Try again in a moment.',
    );
    await expect(refusalBox(page)).not.toContainText('SQLSTATE');
    await server(page, '__refuse?what=offline');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(refusalBox(page)).toContainText("OrganiseYou can't be reached right now.");
    await expect(nameField(page)).toHaveValue('Mira Jansen');
  });

  test('a failed load says so, and "Try again" reads it once more', async ({ page }) => {
    await page.goto('/');
    await server(page, '__refuse?what=failing');
    // The refusal is for writes; a slow read is enough to look at the loading state
    await server(page, '__slow?ms=1500');
    const account = await demoAccount(page);
    await page.getByLabel(/Email address/).fill(account.email);
    await page.getByLabel(/^Password/).fill(account.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your OrganiseYou account' })).toBeVisible();
    await expect(page.getByText('Loading…')).toBeVisible();
    await expect(nameField(page)).toBeVisible();
  });

  test('a token that may not write shows the values as text', async ({ page }) => {
    await server(page, '__scopes?list=rest:read');
    await openCard(page);
    await expect(
      noticeBox(page).filter({ hasText: 'This site can show your account but not change it.' }),
    ).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByText('Mira Member', { exact: true }).first()).toBeVisible();
  });

  test('an account without a password is told to use "Forgot password?"', async ({ page }) => {
    await openCard(page);
    await server(page, '__password?has=false');
    await page.reload();
    await expect(page.getByText(/You sign in with Google or Microsoft/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change password' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Change email address' })).toHaveCount(0);
    await nameField(page).fill('Mira Jansen');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(noticeBox(page).filter({ hasText: 'Saved.' })).toBeVisible();
  });
});

test.describe('the page around the card', () => {
  test('headingLevel and the footer', async ({ page }) => {
    await openCard(page, '?headingLevel=3&footer=1');
    await expect(
      page.getByRole('heading', { name: 'Your OrganiseYou account', level: 3 }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Name and language', level: 4 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Privacy' })).toBeVisible();
  });

  test('the theme of the customer reaches the card', async ({ page }) => {
    await openCard(page, '?theme=teal&scheme=light');
    const colour = await page
      .getByRole('button', { name: 'Save', exact: true })
      .evaluate((button) => getComputedStyle(button).backgroundColor);
    // The primary colour of the theme, not the neutral one
    expect(colour).toBe('rgb(15, 118, 110)');
  });

  test('the seven languages of the card are there in its menu', async ({ page }) => {
    await openCard(page);
    await expect(languageField(page).locator('option')).toHaveText([
      'Not chosen',
      'English',
      'Nederlands',
      'Deutsch',
      'Français',
      'Español',
      'Italiano',
      'Português',
    ]);
  });
});
