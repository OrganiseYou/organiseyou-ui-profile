# @organiseyou/ui-profile

A profile editor for your own dashboard, in React: the name and language, the email address and the password of the
person's one OrganiseYou account, with every refusal shown. Use the ready-made card in your own look, or take the hooks
and draw your own markup.

> **Version `0.1.0`.** It needs `@organiseyou/ui` `0.1.0` and `@organiseyou/sdk` `1.4.3` (`oy.account`), and an
> OrganiseYou release with the profile calls (`PATCH /rest/me` and `POST /rest/me/password`, `POST` and `DELETE`
> `/rest/me/email`). Versions stay `0.x` until our own dashboard runs on these packages, then `1.0` (decision D1025).
> Until then a minor version may change the interface.

## Install

React 19, `react-dom`, `@organiseyou/ui` (the theme, the texts and the controls) and `@organiseyou/sdk` are peer
dependencies. The card sits inside the sign-in of `@organiseyou/ui-login`, which is not a dependency: any way of having a
signed-in client works.

```bash
npm install @organiseyou/ui-profile @organiseyou/ui @organiseyou/sdk react react-dom
```

ESM only. Node.js 22 or later for the build tools.

## Quick start

```tsx
import { Login, LoginGate } from '@organiseyou/ui-login';
import { Profile } from '@organiseyou/ui-profile';
import { createClient, OrganiseYouProvider } from '@organiseyou/ui';
import '@organiseyou/ui/styles.css';
import { createRoot } from 'react-dom/client';

// Once, at the top of a module. Never inside a component (see the README of @organiseyou/ui-login, "Make the client once").
const oy = createClient({ baseUrl: 'https://api.example.test/api/acme' });

createRoot(document.getElementById('root')!).render(
  <OrganiseYouProvider client={oy}>
    <LoginGate fallback={<Login />}>
      <Profile confirmedUrl="https://app.example.test/account" />
    </LoginGate>
  </OrganiseYouProvider>,
);
```

`example/` has a running version: the card behind a sign-in, against a fake server. See
[CONTRIBUTING.md](CONTRIBUTING.md) for how to run it.

## One account

A person has one OrganiseYou account. It is the same in every organisation, so a change made here holds everywhere, and the
mails that follow a change come from OrganiseYou. The card says so above every section and in every state ("You use this one account on OrganiseYou and in every organisation you belong to. What you change here
changes everywhere, not only in :org."). Its heading and that line
are ordinary texts you may reword with `texts` (decision D1394, D1420); the line cannot be hidden, and an empty text shows
the package's own. If you reword it, keep saying that the account is shared.

## Two things to set up in OrganiseYou

1. **The address the confirmation comes back to.** A change of email address is confirmed on a page of OrganiseYou that
   opens from a link in the mail to the **new** address. `confirmedUrl` is where that page sends the person afterwards
   (sent as `redirect_url`), and OrganiseYou only sends a person to an address its owner listed. Add the address in
   **Settings › Organisation › Organisation profile › Apps and API access**, or register a client app for your website.
   Until then a request with `confirmedUrl` is refused with `invalid_redirect` ("Changing your email address is not set up for this site yet.")
   and the page logs the address to list. Without `confirmedUrl` the page says "You can close this page".
2. **Your page's origin** must be allowed to call the organisation's API (its CORS setting, or a client app registered for
   your website). A browser on a site that is not allowed sees the same failure as a lost connection.

The token must carry `rest:write`. Without it the card shows the values as text, with no way to change them.

## `<Profile>`

One card, three sections that each save on their own with their own message box: **name and language**, **email
address**, **password**. It reads `GET /rest/me` once, and draws no field while it loads.

| Prop                     | What it does                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `confirmedUrl`           | Where the confirmation page of the email change sends the person. Must be listed in Settings                                     |
| `show`                   | `{ details, email, password }`, each default `true`. Hiding a section is **not access control** (see below)                      |
| `headingLevel`           | The card's heading level, 1 to 5 (default 2). The sections' headings are one lower                                               |
| `texts`                  | Texts that replace the package's own, per language and key: `{ en: { 'profile.card.title': 'Your account' } }`                   |
| `onSaved(section, user)` | After a save: `'details'`, `'password'`, `'email_requested'` or `'email_cancelled'`, with the person as they are now             |
| `onLocaleSaved(locale)`  | After a saved language. The card sets the provider's language itself when the provider has no `locale`; else the page decides it |
| `onPasswordChanged()`    | After the password was changed                                                                                                   |
| `onEmailChangeRequested` | After the server took a request for another address                                                                              |
| `footer`                 | Your own links (privacy, terms) at the foot of the card                                                                          |

What the card does:

- **Name and language.** Sends only what changed (one `PATCH /rest/me`); "Nothing changed, so nothing was saved." when nothing did. The menu lists the
  seven languages, each by its own name and with its own `lang`; "Not chosen" for an account that never chose one. A saved
  language redraws the card in that language when the provider has no `locale`.
- **Email address.** The new address and the current password. After a `202` the card says "Check your new mailbox" with
  the address exactly as typed, in the same words whether that address has an account or not. The address only changes
  when the person opens the link. While a change waits (`pending_email`) the card shows it with "Cancel the change" and
  "Send the link again", and looks again when the tab becomes visible (at most once in 10 seconds), so it says when the
  address changed, the link ran out or the change was cancelled elsewhere.
- **Password.** The current one and a new one (one field with Show). Saving ends every other sign-in of the person, and the
  text above Save says so; the person stays signed in here. A network failure while saving says the card cannot tell
  whether it was saved, and keeps both fields.
- **An account without a password** (signed up with Google or Microsoft): name and language can be saved; the email and
  password sections explain to use "Forgot password?" on the sign-in page. There is no link button (D1421).
- **Refusals.** Each `422`, `409 no_password`, `400 invalid_redirect`, `403 not_while_logged_in_as` (every section turns
  read-only), `403 account_blocked`, `403 organization_blocked`, `429` (with the wait, shown and respected, per section),
  a lost connection and a server error shows its own text, under its field or in a message box that takes focus. The
  server's English message is never shown.
- Deleting the account is not offered (D1399).

### `show`: hiding is not access control

`show` says what is drawn. **It does not close anything**: a token with `rest:write` can still call
`POST /rest/me/password` whatever the card draws. What a client app may do is decided by its scopes in Settings.

## The hooks: your own markup

`@organiseyou/ui-profile/hooks` has no markup and no styles, and never loads Astryx: it imports `@organiseyou/ui/core` only.

```tsx
import { useProfile, useProfileDetails } from '@organiseyou/ui-profile/hooks';

function OwnName() {
  const profile = useProfile();
  const details = useProfileDetails();
  if (profile.status !== 'ready') return null;
  // details.save({ name: 'Gina' }) sends only what differs from profile.user
  // details.status, details.error, details.fieldErrors.name?.text, details.waitSeconds
}
```

| Hook                  | Gives                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `useProfile()`        | `{ status: 'loading' \| 'ready' \| 'error' \| 'signedOut', user?, organisationName?, readOnly?, error?, refresh() }`: the person, read once per client |
| `useProfileDetails()` | `{ save({ name?, locale? }), status, error?, fieldErrors, waitSeconds }`. Sends only what differs; `unchanged` when nothing does                       |
| `useEmailChange()`    | `{ request({ email, currentPassword }), cancel(), status, sentTo?, pending?, outcome?, error?, fieldErrors, waitSeconds }`                             |
| `usePasswordChange()` | `{ save({ currentPassword, newPassword }), status, error?, fieldErrors, waitSeconds }`                                                                 |
| `useProfileText()`    | `useText()` with the profile's texts, in seven languages                                                                                               |

The local checks (an empty or too long name, a malformed or unchanged address, a password under 8 characters or equal to the
current one) run inside the hooks, so your own markup gets them too and nothing is sent on a miss.

`ProfileError` is the one error shape: `{ code, text, field?, retryAfterSeconds?, detail?, contact? }`. `code` is one of
`name_required`, `name_too_long`, `name_refused`, `locale_refused`, `email_required`, `email_invalid`, `email_too_long`,
`email_same`, `email_refused`, `current_password_required`, `current_password_wrong`, `new_password_required`,
`password_too_short`, `password_same`, `password_refused`, `password_unknown`, `no_password`, `invalid_redirect`,
`logged_in_as`, `rate_limited`, `account_blocked`, `organization_blocked`, `setup`, `network`, `server`. A code the package
does not know is `server`. `field` is `name`, `locale`, `email`, `currentPassword` or `newPassword` for a field problem.
`text` is the translated sentence. `detail` is the server's English message, for your console: **it is never shown to the
person**. The mapping is by `kind`, `status`, `code`, `reason` and `contact` of the SDK's error, never by its text.

**No password is kept.** No hook returns, logs or stores a password: `request()` and `save()` drop it when the call ends,
and it is in no error, log hook or state of the card.

## Texts and languages

Every text exists in German, English, Spanish, French, Italian, Dutch and Portuguese, under keys such as
`profile.card.title`. The language is the provider's `locale`; without one it is the browser's language when the
organisation offers it, else the organisation's first language. Change any text with `texts` on `<Profile>` or on the
provider. A key your override does not have in the language in use falls back to the package's own text in that language,
then to English. A refusal may be reworded, not hidden.

## Look

The card is drawn with the controls of `@organiseyou/ui`, so it takes its theme from `<OrganiseYouProvider theme>`: twelve
variables, light and dark, and the contrast check. This package brings no stylesheet of its own.

## Accessibility

WCAG 2.2 AA is the target, and what a test can show is tested. Every field has a visible label, its `autocomplete` value
(`name`, `email`, `current-password`, `new-password`, and a hidden `username` in the email and password forms so that a
password manager picks the right entry) and its error linked with `aria-describedby` and `aria-invalid`; a refusal is a
`role="alert"` box that takes focus, a saved change a `role="status"` that is read once; a busy or waiting button is
`aria-disabled` and stays in the Tab order; focus never falls to the page; paste and password managers are never blocked;
the spinners stand still and no form animates with `prefers-reduced-motion`. axe runs on the closed, email-open,
password-open, sent, pending, read-only and error states in light and dark, at 320 and 1280 px (`e2e/a11y.spec.ts`).
Password managers and screen readers are checked by a person before each release ([CONTRIBUTING.md](CONTRIBUTING.md)).

## Limits of this version

- `oy.account.get()` does not change the session's user (only `update()` does). After an address change confirmed on
  OrganiseYou's page, `useSession().user.email` of `@organiseyou/ui-login` keeps the old address until the next sign-in.
  The card itself shows the new one.
- A refusal because of a platform admin's "log in as" shows after the first refused save: reading it from `GET /rest/me` on
  load needs a field the server does not send yet.

## Size

Measured on the example app's production build (`npm run build && npm run size`): what its page loads at the start, each
file gzipped. The languages, which load when chosen, are not counted.

| Page                                          | JavaScript | CSS     | Budget                   |
| --------------------------------------------- | ---------- | ------- | ------------------------ |
| `index.html`: `LoginGate`, `Login`, `Profile` | 282.1 kB   | 57.8 kB | JS 296.0 kB, CSS 60.7 kB |

Most of it is `@organiseyou/ui` and the sign-in. `npm run size` fails a build above the budget.

## Development

[CONTRIBUTING.md](CONTRIBUTING.md) has the commands, the rules, the release steps, and the checks that only a person can do.

## Licence

MIT. See [LICENSE](LICENSE).
