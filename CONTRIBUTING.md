# Contributing

These rules apply to everyone who changes this repository, people and AI tools alike. `@organiseyou/ui-profile` (a profile editor) is built on
`@organiseyou/ui` and `@organiseyou/sdk`; the set-up it shares with the other UI repositories is described in
[docs/repository-setup.md](docs/repository-setup.md) of `organiseyou-ui`.

## Set up

You need Node.js 22.18 or later (24 is what CI uses for the build) and npm.

```bash
npm ci
npm run build          # dist/: the JavaScript (one file per source file) and the declarations
npm run lint           # ESLint and a Prettier check; `npm run format` fixes the format
npm run typecheck
npm test               # unit and component tests, axe for structure, the hooks-only fixture
npm run test:dist      # checks the files that `npm run build` wrote
npm run e2e            # the browser tests (Playwright), against the example app and a fake server
npm run build && npm run size   # the size of the example's page (built alone) against its budget
npm run smoke          # installs the packed package into an empty app, builds it and renders it on the server
```

The browser tests need a browser: `npx playwright install chromium` once. Where the Chromium that Playwright downloads
cannot run (NixOS), point `OY_CHROME_PATH` at an installed Chrome, for example
`OY_CHROME_PATH=$(which google-chrome-stable) npm run e2e`.

Tests hand the SDK's own `fetch` option the fake server in `fixtures/fake-server.mjs`, which speaks the sign-in, `GET
/rest/me` with the profile fields and the four profile calls, and refuses what the real server refuses (a `422` per
field, `409 no_password`, `400 invalid_redirect`, `403 not_while_logged_in_as`, `429` with `Retry-After`). A password change
ends every other session of the person and keeps the one that made it. `test/interactions/` holds copies of the shared
conformance set 11 of `organiseyou-sdk-typescript`, never edited by hand: `source.json` has the commit and the SHA-256 of
each file, and `.prettierignore` leaves the folder alone. A test never opens a socket to a real server or uses a real
token. Build a token-shaped value at run time, never write one in a file: the secret scan fails on a string that looks
like a credential, and so does a pull request that holds one.

## The example app

`example/` is a Vite app that uses the **built** package through the names a customer uses, so run `npm run build`
first. Start the fake server and the app in two terminals:

```bash
node scripts/fake-server.mjs     # http://localhost:4032/api/acme, prints a demo account at /__demo
npm run example                  # http://localhost:5195/ (the profile card), behind a sign-in
```

The ports are 4032 (the fake server), 4185 (the example build the browser tests use) and 5195 (`npm run example`), so
this repository's browser tests do not meet the ones of another UI repository. The page takes `?scheme=light|dark`,
`?lang=nl` (fixes the language, so a saved language is only reported), `?theme=teal`, `?confirmed=1` (sends a
`confirmedUrl`), `?headingLevel=3`, `?footer=1` and `?store=memory`. The fake server has switches for the browser tests
(`/__reset`, `/__refuse?what=…`, `/__slow?ms=…`, `/__confirm` for "the person opened the link in the mail", `/__drop`,
`/__scopes?list=…`, `/__password?has=false`, `/__state` and `/__calls` for what it was asked).

Against a local OrganiseYou organisation instead, set `VITE_OY_BASE_URL` (for example
`VITE_OY_BASE_URL=https://organiseyou.ddev.site/api/acme npm run example`). CI never does that.

## Where Astryx may be imported

Nowhere in this repository (decision D1026): only `organiseyou-ui` imports it. ESLint refuses `@astryxdesign/*` in every
file, `import()` and `require()` too, and `test/lint-astryx-rule.test.ts` proves the rule fires. The hooks load without
it: a fixture renders them with `@astryxdesign/*` aliased to a module that throws, and `npm run test:dist` reads the built
files. The screens use the controls of `@organiseyou/ui`.

## Dependencies

- Exact versions for every development dependency: a range is refused by `test/dist/built-package.test.ts`.
- `@organiseyou/ui`, `@organiseyou/sdk`, `react` and `react-dom` are peers. Nothing is a dependency.
- `@organiseyou/ui-login` is a development dependency, for the example app's `LoginGate`.
- A new dependency of any kind needs agreed work first.

## Start from the default branch

Start every change from the latest `origin/main`:

```bash
git fetch origin main
git switch --no-track -c uip-50-short-title origin/main
```

## One change, one pull request, one commit

- One change gets one branch, one pull request and one commit on `main`.
- Always merge with **Squash and merge**. The commit on `main` takes the pull request's title.
- Commit as often as you like on your branch. Those commits do not reach `main`.
- If a pull request changes more than 50 files, split it.

## Pull request title

An id for the work, a colon and what the change does. Work with no id uses one of the types `fix`, `docs`, `ci` or
`chore`, with an optional scope.

```text
UIP-50: @organiseyou/ui-profile
fix: Keep focus on the Show button when it is pressed
docs(readme): Explain the show prop
```

A new feature needs agreed work first, so there is no `feat` type.

## Pull request description

Say what changed and why, how you checked it, and what a reviewer should look at. Never paste a token, a password or a
real address of an OrganiseYou server into a pull request, an issue or a test.

## Draft pull requests run no checks

Every job costs build minutes, so a draft pull request runs none. Run `npm run lint`, `npm run typecheck`, `npm test`,
`npm run build` and `npm run test:dist` yourself while it is a draft, and `npm run e2e` and `npm run size` when the
change touches a screen. Marking it **ready for review** starts six checks: lint, typecheck, test, e2e, size and
gitleaks. Do not merge a pull request while one of them is red.

## What goes in the repository

- No secret: no token, key, password or private address, not even an old one. Use `api.example.test`, `acme` and
  `user@example.test` in examples and tests.
- The licence is MIT: see `LICENSE`.
- No feature flags and no environment switches in the package.
- Texts: every key exists in all seven languages (de, en, es, fr, it, nl, pt). A parity test fails on a missing one.
  "Sign in" (never "log in"), "organisation" with an s.

## Publishing a release on npm

The package lives on npm as `@organiseyou/ui-profile`, in the `organiseyou` organisation. A release is published by the
`Release` workflow (`.github/workflows/release.yml`) when a version tag is pushed. No npm token is stored anywhere: npm
trusts that workflow in this repository, and attaches a provenance statement that links the published files to the run.

1. In a pull request: set the new `version` in `package.json` and move the lines under `## Unreleased` in
   `CHANGELOG.md` to a heading `## <version> - <date>`. Merge it.
2. On the merged `main`: `git tag v<version>` and `git push origin v<version>`.
3. The workflow waits for an approval in the environment `npm`. After the approval it checks that the tag,
   `package.json` and `CHANGELOG.md` name the same version, that the version is not on npm yet and that no dependency
   comes from a file (`scripts/check-release.mjs`), runs the checks, shows the file list and publishes.

A version with a hyphen (`0.1.0-next.0`) is a pre-release: it is published to the `next` tag, so `npm install
@organiseyou/ui-profile` keeps giving the last stable version. A published version can never be changed or reused: a mistake
needs a new version number.

This needs two things set up once, outside the repository:

- On npmjs.com, in the package's settings under "Trusted publishing": GitHub Actions, organisation `OrganiseYou`,
  repository `organiseyou-ui-profile`, workflow filename `release.yml`, environment `npm`, with `npm publish` allowed. The
  same from a terminal: `npm trust github @organiseyou/ui-profile --file release.yml --repo OrganiseYou/organiseyou-ui-profile
--env npm --allow-publish`. A package that was never published has no settings page, and whether `npm trust` works for
  it is not verified: if it refuses, publish a first version by hand, once (`npm publish --tag next`), then set the
  trusted publisher.
- On GitHub, an environment named `npm` with required reviewers.

If the `Publish` step fails with `OIDC token exchange error - package not found` and `404 Not Found - PUT
https://registry.npmjs.org/@organiseyou%2fui-profile`, the trusted publisher on npmjs.com is missing or does not match. Nothing
was published, so the version is still free. Fix the trusted publisher, then re-run the failed run with `gh run rerun
<run id>`; no new tag is needed.

Publishing by hand from your own computer still works (`npm run build`, `npm publish --dry-run`, `npm publish --tag
next`), but such a version carries no provenance.

## Before a release: the checks that only a person can do

Three checks of the acceptance criteria (ux-profile.md, section 9) that a test cannot make. Name the browser and version
in the pull request and write what happened.

1. **A password manager** (the browser's own and one extension) on the example app: it fills Current password in the
   email and the password form, offers a generated password in New password, and offers to update the saved entry after a
   password change (criterion 46).
2. **A screen reader** (NVDA with Firefox, or VoiceOver with Safari): entering the card reads the heading and the
   one-account line; a refused save reads the message box; a saved change reads the status once (criterion 52).
3. **200 % text size at 320 px** with a 60-character address: nothing is cut off and there is no sideways scroll
   (criterion 51; `e2e/a11y.spec.ts` checks the wrapping, a person checks the text size).
