# TASK-003 Web fixes: scope

## Goal

Fix the web findings from the December 2026 review (M5, M6, L12) in `letter-rip-web`, and leave the web test setup in a state where `npm test` runs green, so later web tasks start from a working suite.

## Users

Players using the Angular client: signed-in players, guests, and anyone who opens the learn or match-detail modal during a game.

## In scope

- Auth interceptor: refresh only on a real auth rejection, one retry, no logout loop, and no logout for guests (M5, L12).
- Modals: Escape closes them, the game keyboard is blocked while an overlay modal is open, and basic dialog semantics with focus handling (M6).
- Karma/FirefoxHeadless setup committed, and the existing scaffolding specs fixed so the suite compiles and runs.
- New specs for the interceptor, the modal and the keyboard guard.

## Acceptance criteria

- [ ] A 401 from a public or guest endpoint, or from a framework error response, never refreshes tokens and never sends the user to `/login`.
- [ ] A 401 on an authenticated request triggers exactly one refresh and one retry. If the retry also gets 401, tokens are cleared and the user goes to `/login` once, with no loop.
- [ ] Concurrent 401s still share a single refresh call.
- [ ] When the API rejects a refresh (401 or 403), tokens are cleared without a redirect. When the refresh fails because of a network error or a 5xx response, tokens are kept so the next request can retry.
- [ ] Escape closes the learn, match-detail, give-up confirm and result modals.
- [ ] While the learn or match-detail modal is open, letters, Backspace and Enter do not change or submit the board behind the overlay.
- [ ] Modals expose `role="dialog"`, `aria-modal="true"` and an accessible name from their title. Focus moves into the modal on open and returns to the previously focused element on close.
- [ ] Clicking the overlay still closes the open modal.
- [ ] The Karma setup (FirefoxHeadless) is committed and `npm test -- --watch=false` passes.
- [ ] `npm run build` passes.
- [ ] No API repo change and no user-visible text change beyond existing translation keys.

## Out of scope

- Moving tokens out of `sessionStorage`, and treating a token without `exp` as expired (review L13). Kept as a later task.
- Token rotation, refresh denylist, server-side logout (API side, not built).
- Full Tab focus trap and `inert` on the whole page behind the overlay; only the game keyboard is blocked and focus is moved and restored.
- Any API change, visual redesign, new feature, or dependency change beyond what the Karma setup already has.
