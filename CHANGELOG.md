# Changelog

All notable changes to this package are written here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The package follows
[Semantic Versioning](https://semver.org/), with `0.x` until the OrganiseYou dashboard itself runs on these packages
(decision D1025), then `1.0`: until then a minor version may change the interface.

## Unreleased

## 0.1.0 - 2027-01-02

The first release, published under `latest`, so `npm install @organiseyou/ui-profile` gives it. Needs `@organiseyou/ui`
0.1.0 and `@organiseyou/sdk` 1.4.3 (`oy.account`), and an OrganiseYou release with the profile calls (`PATCH /rest/me` and
the three below it).

### Added

- `@organiseyou/ui-profile/hooks`, which imports `@organiseyou/ui/core` only and never loads Astryx: `useProfile`,
  `useProfileDetails`, `useEmailChange`, `usePasswordChange`, the `ProfileError` and its codes, the local checks, the
  seven languages by their own names and the texts of the profile.
- `@organiseyou/ui-profile`: the hooks, and `Profile`, drawn with the controls of `@organiseyou/ui`.
- `Profile`: one card for the person's one OrganiseYou account, with three sections that each save on their own, with
  their own message box. The card says, above every section and in every state, that the account is the same in every
  organisation and that what changes here changes everywhere (D1400). Its heading ("Your OrganiseYou account", D1420) and
  that line are ordinary texts a customer rewords with `texts`; an empty text shows the package's own.
  - Name and language: only what changed is sent; "Not chosen" for an account that never chose a language; the seven
    languages by their own names, each with its own `lang`. A saved language sets the provider's language when the
    customer gave the provider no `locale`.
  - Email address: a new address and the current password; "Check your new mailbox" after a `202` (the same words for an
    address that has an account and one that has none); a change that waits (`pending_email`) with "Cancel the change"
    and "Send the link again"; the card looks again when the tab comes back, at most once in 10 seconds, and says when the
    address changed, the link ran out or the change was cancelled elsewhere. `confirmedUrl` is sent as `redirect_url`.
  - Password: the current and a new one (one field with Show), with what it ends said above Save ("signed out everywhere
    else"); the person stays signed in here; a network failure while saving says it cannot tell whether it was saved and
    keeps both fields.
  - An account without a password (Google or Microsoft): an explanation to use "Forgot password?" on the sign-in page,
    with no link button (D1421). Name and language stay editable.
- The refusals, each with its own text on its field or in a message box that has focus: every `422` per field,
  `no_password`, `invalid_redirect`, `not_while_logged_in_as` (every section turns read-only), `account_blocked`,
  `organization_blocked`, `429` with the wait (shown and respected), a network failure and a server error. The server's
  English message never reaches the page.
- A token without `rest:write` shows the values as text, with no way to change them.
- The texts in seven languages (de, en, es, fr, it, nl, pt) and a `texts` override per language and key. `headingLevel`,
  `show` (hiding a section is never access control), `footer`, `onSaved`, `onLocaleSaved`, `onPasswordChanged` and
  `onEmailChangeRequested`.
- Password-manager attributes (`autocomplete` `name`, `email`, `current-password`, `new-password`, a hidden `username`),
  a keyboard-only path through the card, focus that never falls to the page, and a status region that exists before it
  speaks.

### Known limits

- `oy.account.get()` does not change the session's user (only `update()` does), so after an address change that was
  confirmed on OrganiseYou's page, `useSession().user.email` of `@organiseyou/ui-login` keeps the old address until the
  next sign-in. The card itself shows the new one.
- A refusal because of a platform admin's "log in as" shows after the first refused save. Reading it from `GET /rest/me`
  on load needs a field the server does not send yet.
