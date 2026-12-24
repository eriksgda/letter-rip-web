# TASK-009 QA fixes: plan

## Approach

1. Create branch `fix/qa-fixes` from `origin/main` (`dddb479`) in a new worktree (`/home/eriksgda/Projects/letter-rip-web-tasks/TASK-009`), copying this task's docs. Leave the parked TASK-006 worktree/branch untouched; reuse its plan ideas without merging it.
2. Auth service (`src/app/services/auth.service.ts`):
   - move token reads/writes/removes to `localStorage`; wrap all storage calls in try/catch helpers;
   - migrate `sessionStorage` token keys once at construction (only when absent in `localStorage`), then delete `sessionStorage` copies;
   - validate JWT payload shape and numeric `exp`; treat malformed or exp-less tokens as invalid/expired; `isAuthenticated()` requires a valid unexpired access token or a structurally valid, unexpired refresh token;
   - expose a session check/epoch (or compare the stored refresh token snapshot) for the interceptor. Avoid noisy `console.error` on expected invalid tokens.
3. Auth interceptor (`src/app/interceptors/auth.interceptor.ts`):
   - keep single-flight refresh (`refreshRequest$`), but capture the refresh token (or session epoch) used to start it; after it resolves, only write refreshed tokens and retry if the session is unchanged; otherwise drop the result and error the request without navigation;
   - on refresh rejection 401/403: clear tokens and redirect once to `/login` (skip if already cleared by another path or already navigating); keep current behaviour for network/5xx (tokens kept, no redirect);
   - ensure concurrent requests share the same refresh and only one navigation occurs.
4. Storage safety: add try/catch helpers for `sessionStorage` reads/writes/removes used by `GuessesComponent` (active session, guest session, partial rows, key actions as needed) and any other game storage call sites; blocked storage degrades gracefully (no crash; game can still start/play without persistence).
5. Game load timeout: pipe `timeout(...)` (about 20-25s, single constant) into the initial bootstrap requests in `GuessesComponent` (`startNewGameRequest`, `startGuestNewRequest`, `resumeGuestGameRequest`, `getSession` resume, `startDailyRequest`, `loadActiveOrStart` active check). On timeout set `isLoading=false`, `loadError=true` so the existing error/retry UI appears; `retryStart()` already restarts the right request. Ensure subscriptions are cleaned up (takeUntilDestroyed or existing pattern) and tests use fakeAsync/tick where needed.
6. Theme service (`src/app/services/theme.service.ts`): register a `window` `storage` listener; when `key === 'letter-rip-theme'` and the new value is valid (`system`/`light`/`dark`), update `preference` and apply; on removal/null reset to `system`; always apply current resolved theme; fall back safely if `addEventListener` missing. Keep existing matchMedia listener. Add spec for cross-tab event.
7. Tap targets and contrast:
   - CSS: auth layout action buttons, game learn FAB, modal close at all breakpoints, primary-input password toggle: min 44x44px hit area (use padding/min-width/height; keep icon size);
   - add a darker green keyboard-correct token pair per theme (e.g. `--keyboard-key-correct-bg`/shadow or reuse existing keyboard hover tokens) in `themes.scss` / `variables.scss`; use it for `.key.correct` only so white small labels reach >=4.5:1; keep `--tile-correct-bg` `#2F9E5B` and `--tile-present-bg` `#D8A516` unchanged. Compute and report ratios with a small node script.
8. Accessibility:
   - extend `PrimaryInputComponent` with optional inputs for invalid state and error id (or pass via host attributes) so `aria-invalid` and `aria-describedby` land on the inner `<input>`; give error `<p>` elements unique ids (`login-username-error`, etc.) in login, signup and account settings; add `aria-live="polite"` or `role="alert"` where it fits without double announcements. Keep existing labels and error visibility logic;
   - leaderboard tabs in `game.component.html`: give each tab an `id`, `aria-controls` pointing to the panel; give the panel `role="tabpanel"`, matching `id` and `aria-labelledby` of the active tab (a single panel id can reference the active tab's id, or one panel per list if simpler);
   - modal focus trap in `ModalComponent`: on open remember active element (exists), move focus to close button (exists); on `keydown` Tab/Shift+Tab wrap within focusable elements inside the host; while open, set `inert`/`aria-hidden` on sibling app content (for example `document.querySelector('app-root')` children other than the modal host) and clear on close, being careful with nested modals (learn modal inside guesses plus external overlay) and not inerting the modal host itself. Add tests; restore focus on close.
9. Copy and docs:
   - `en.json`/`pt.json`: `daily.cardAvailableBody` -> "One try per letter. Same word for every player." / "Uma tentativa por letra. A mesma palavra para todos os jogadores." (keep JSON formatting and parity);
   - `README.md`, `translations/README-ptBR.md`: tokens in localStorage, migration, refresh failure redirect, 5xx behavior, storage key table, cross-tab theme, Node 22 recommendation (`.nvmrc`) while keeping supported range accurate, security headers/CSP note.
10. `vercel.json`: add `headers` for `/(.*)` with X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, CSP (self + inline as required + fonts.googleapis.com/fonts.gstatic.com + production API origin in connect-src + img self/data + frame-ancestors none/base-uri self/form-action self). Validate JSON. To verify CSP locally, serve `dist/letter-rip-web/browser` with a small local server that injects the same headers and smoke-test scripts/styles/fonts/API calls in the browser; document what was verified.
11. Tests:
   - rewrite guard specs with real behaviour;
   - expand `auth.service.spec.ts`, `auth.interceptor.spec.ts` for all new auth paths (migration, localStorage persistence, malformed/exp-less tokens, blocked storage, logout race, refresh rejection navigation, concurrent refresh single navigation, 5xx keep);
   - add behaviour specs for login, signup, daily hub, game history/leaderboard states, account settings, share service fallback, modal focus trap/background inert, theme cross-tab, and game-load timeout; clear both storages in `beforeEach`/`afterEach` of every auth-touching spec;
   - keep test count growing meaningfully; report final count and coverage of new specs.

## Files likely to touch

- `src/app/services/auth.service.ts`, `src/app/services/auth.service.spec.ts`
- `src/app/interceptors/auth.interceptor.ts`, `src/app/interceptors/auth.interceptor.spec.ts`
- `src/app/services/guard/authguard.guard.spec.ts`, `reverse-authguard.guard.spec.ts`
- `src/app/services/game/game-session-storage.ts` (helpers), `src/app/components/guesses/guesses.component.ts/.scss/.html` as needed
- `src/app/services/game/game.service.ts` (only if timeout lives there; otherwise component)
- `src/app/services/theme.service.ts`, `theme.service.spec.ts`
- `src/app/components/modal/modal.component.ts/.html/.scss`, `modal.component.spec.ts`
- `src/app/components/primary-input/primary-input.component.{ts,html,scss}`
- `src/app/components/auth-layout/auth-layout.component.scss`
- `src/app/pages/game/game.component.{html,scss,spec.ts}` and new specs for daily hub/settings/share as appropriate
- `src/app/pages/login/*`, `src/app/pages/signup/*`, `src/app/components/account-settings/*`
- `src/styles/themes.scss`, `src/styles/variables.scss`
- `src/assets/i18n/en.json`, `pt.json`
- `vercel.json`
- `README.md`, `translations/README-ptBR.md`
- `docs/tasks/TASK-009-qa-fixes/*`

## Validation

- `npm test -- --watch=false` and `npm run build`; `npx tsc --noEmit -p tsconfig.app.json`; `git diff --check`.
- Audit: no leftover sessionStorage auth token reads/writes in `src` except migration/removal; i18n parity counts match; no hardcoded colours outside `themes.scss`; contrast numbers computed for keyboard correct keys; `vercel.json` parses and headers verified locally with the static server smoke test.
- Report what was browser-tested locally with headers vs code/test only.
- Do not commit, push, open PR, merge or deploy; Erik approves the diff first.

## Risks

- Auth/interceptor changes are sensitive: refresh/logout races, concurrent requests and guards must not cause redirect loops or log out healthy sessions. Keep tests for both happy and rejected/5xx paths.
- Moving tokens to `localStorage` makes them persist across tabs and browser restarts (intended); mention in README.
- Modal focus trapping with multiple modal instances/overlays can break keyboard focus; test open/close/escape and nested cases.
- CSP could break fonts, scripts or API calls if a source is missed; verify locally with identical headers and keep it minimal but functional.
- Many specs share browser storage in one Karma run; clean both storages in every auth-touching spec.
- The 20-25s timeout could fire during a very slow cold start; existing Retry UI then lets the player retry once the API is warm.
