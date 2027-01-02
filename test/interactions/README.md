# Interactions

Copies of recorded exchanges of the shared conformance set 11 (`OrganiseYou/organiseyou-sdk-typescript`, `conformance/`,
SDK 1.4.3), the answers the SDK's own tests run against: the sign-in, `GET /rest/me` with the profile fields, the four
profile calls and their refusals. `source.json` says which set and commit, and holds the SHA-256 of each file; a test
checks them. They are never edited by hand: replace them from a newer set.

`test/support/organisation.ts` serves them to the SDK through its own `fetch` option, so no test opens a socket.
