# TASK-009 QA fixes: scope

## Goal

Fix the verified bugs and polish findings from the QA pass on merged `main` (`dddb479`), so sessions survive phone tab closes, logout cannot be undone by a late token refresh, auth pages recover from stale tokens, storage errors do not crash the app, and the accessibility, touch-target, copy, docs and deployment-header issues are closed.

## Context

QA pass on 23 Dec 2026 by Code Reviewer and Planner (report after TASK-007 and TASK-008 deploy) found no blockers, 2 High, 3 Medium and several Low findings. Erik approved fixing them: "fix" (23 Dec 2026).

The parked TASK-006 auth-persistence work is unparked in this task on a fresh branch from current `main`; its old worktree and branch stay untouched. Token persistence still follows the TASK-006 approach: store tokens in `localStorage`, migrate existing `sessionStorage` tokens once, clear both on invalidation.

## Users

Signed-in players (phones and desktop), guests, keyboard and screen-reader users, and phones at 320-430px widths.

## In scope

### 1. Auth session persistence and robustness

- Store `auth-access-token` and `auth-refresh-token` in `localStorage` (same key names). One-time migration moves tokens still in `sessionStorage` to `localStorage` when missing there, then removes the `sessionStorage` copies. `clearTokens()` removes token keys from both storages. Guest keys stay in `sessionStorage`; `setAuthTokens()` still clears the guest session/partial-row keys as today.
- **Logout race (High):** a token refresh that resolves after logout (or after another login replaced the session) must not write tokens back or retry the request. Verify the current refresh token/session epoch before saving refreshed tokens; if the session changed, discard the refresh result and fail the request without navigating or restoring a session.
- **Invalid and stale tokens (Medium):**
  - Validate JWT payloads: malformed tokens, non-object payloads and access tokens without a numeric `exp` are invalid (treated as expired/rejected, not valid).
  - `isAuthenticated()` returns false when the access token is missing/expired/invalid and the refresh token is missing/malformed/expired. Guards must send such visitors to the auth pages instead of treating any stored refresh token as logged in.
  - When a refresh is rejected with 401 or 403, clear tokens from both storages and redirect once to `/login` (via the existing single-flight refresh) so a stale token does not leave a broken authenticated shell. Avoid double navigation with concurrent requests and no redirect when the tokens were already cleared. Network or 5xx refresh failures keep tokens and do not redirect.
- **Blocked storage (Medium):** wrap token and game session storage access (`AuthService`, `game-session-storage` helpers or callers in `GuessesComponent`) in try/catch so blocked or throwing `localStorage`/`sessionStorage` never crashes login, token refresh, game start, guess submission or partial-row saving.

### 2. Accessibility and touch targets

- Raise tap targets to at least 44x44 CSS px: auth layout theme and language buttons (currently 36/32px), game Learn button/FAB (34px), modal close button at all widths (34px above 520px, keep 44px on phones), password show/hide toggle (about 28px). Keep the layout tidy; do not redesign the keyboard or board.
- Form errors: connect every field error with the input using `aria-describedby` and set `aria-invalid` on invalid fields in login, signup and account settings. Error text must stay readable by screen readers (add `aria-live` or `role="alert"` where appropriate); IDs must be unique per field and form.
- Leaderboard period tabs: add `aria-controls`, panel `id`, `tabpanel` role and `aria-labelledby` so tabs point at their panel (arrow-key tab navigation is welcome if small and tested).
- Modal: trap Tab/Shift+Tab focus inside the open modal, make the page content behind an open modal inert or hidden from assistive tech, keep Escape close and focus restore working. Closed modals stay untabbable (`inert`).
- Keyboard correct-state keys: keep the approved correct tile `#2F9E5B` with white text and present tile `#D8A516` with dark text unchanged, but give correct keyboard keys a darker green token in both themes so their small white labels reach at least 4.5:1 contrast. Report the measured ratio.

### 3. UX, copy, theme and headers

- Daily card copy: replace the misleading "One try" with one try per letter in English and Portuguese (`daily.cardAvailableBody`); keep i18n key parity.
- Cross-tab theme sync: `ThemeService` listens to `window` `storage` events for `letter-rip-theme` and applies valid changes from another tab (`system`, `light`, `dark`); ignore invalid values and storage errors.
- Slow game load: add a bounded timeout (for example 20-25 seconds) to the initial game requests (free start, active/resume, guest start/resume, daily start) so a hung or cold API shows the existing error screen with "Try again" instead of spinning forever at "Finding a secret word...". Guesses and other requests keep current error handling.
- `vercel.json` headers for all routes: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and a Content-Security-Policy that still allows the app and its resources: `default-src 'self'`, inline scripts/styles as needed by Angular and the inline theme init, Google Fonts (`fonts.googleapis.com` styles, `fonts.gstatic.com` fonts), `connect-src` self plus the production API origin, `img-src 'self' data:`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`. Keep it valid JSON and do not break preview/production asset loading.
- Docs: update `README.md` and `translations/README-ptBR.md`: tokens in `localStorage`, migration from `sessionStorage`, refresh 401/403 clears tokens and redirects to `/login`, network/5xx keeps tokens without redirect, browser storage table rows, cross-tab theme sync, Node 22 recommendation matching `.nvmrc`, CSP/security headers note.

### 4. Tests

- Replace placeholder `should create` specs with real behaviour tests for:
  - both route guards (authenticated vs guest vs invalid tokens);
  - `AuthService` (localStorage persistence, migration, clearing both storages, malformed/exp-less tokens, blocked storage);
  - `authInterceptor` (existing tests plus: reopen with tokens only in localStorage refreshes once; refresh rejected 401/403 clears and navigates to `/login` once even with concurrent requests; 5xx keeps tokens and does not navigate; late refresh after logout does not restore tokens or retry);
  - login and signup components (invalid form does not submit, valid form calls the service and navigates, submit error shows the error/toast);
  - daily hub, game history/leaderboard loading and error/retry states, account settings validation/update/delete confirmation, and share service fallback;
  - modal focus trap/open-close behaviour, theme cross-tab sync, keyboard correct-key token use, and the new game-load timeout path;
  - storage cleanup in every spec touching auth tokens (`localStorage` and `sessionStorage`).
- Existing 55 tests stay green; no new dependencies.

## Acceptance criteria

- [ ] After login or signup both tokens are in `localStorage`; no token keys remain in `sessionStorage`; old `sessionStorage` tokens are migrated once on startup.
- [ ] Reopening `/game` with an empty `sessionStorage` and expired access plus valid refresh token refreshes once and succeeds without redirecting to `/login`.
- [ ] Logout clears tokens from both storages; a refresh resolving after logout cannot write tokens back or retry the request; logging out in one tab is not undone by another tab's late refresh.
- [ ] `/login` and `/signup` do not redirect to `/game` when stored tokens are malformed/expired; a server-rejected refresh (401/403) clears both storages and lands on `/login` once, with no redirect loop; 5xx/network refresh errors keep tokens and stay on the page.
- [ ] Storage access that throws does not crash auth or game flows.
- [ ] Tap targets listed in scope measure at least 44x44 CSS px at phone and mid widths; login/signup/account-settings errors are announced via `aria-describedby`/`aria-invalid`; leaderboard tabs expose `aria-controls`/tabpanel; open modal traps focus and background is inert; closed modal remains inert.
- [ ] Correct keyboard keys meet at least 4.5:1 white-text contrast in both themes; correct and present tiles keep approved colours; theme follows `storage` events from another tab.
- [ ] A hung initial game request times out into the existing error + "Try again" screen (tested), and Retry starts a fresh request.
- [ ] Daily copy reads one try per letter in en and pt; both READMEs match the real token storage, refresh behavior, Node 22 recommendation and headers; i18n key parity holds.
- [ ] `vercel.json` is valid JSON with the listed headers and the app still loads its scripts, styles, favicon, fonts and API calls under the CSP (verified locally with those headers or in a preview build).
- [ ] `npm test -- --watch=false`, `npm run build` and `npx tsc --noEmit -p tsconfig.app.json` pass; `git diff --check` is clean; no API repo changes and no new dependencies.

## Out of scope

- API changes, token lifetimes, refresh rotation, server-side logout, cookies.
- Cross-tab logout sync or cross-device session management.
- Redesigning the 320px board/keyboard layout (internal board scroll and compact key widths stay as they are).
- Palettes beyond the keyboard correct-key contrast token; new fonts or layout redesign.
- Real-phone/manual screen-reader testing (Erik checks after deploy), and unverified timezone display of match history/daily reset (needs API data inspection first).
- Commit, push, PR, merge or deploy (separate approval after diff review).
