# TASK-003 Web fixes: plan

## Approach

Three small, separate changes plus test setup, so each can be reviewed on its own.

### 1. Auth interceptor (`src/app/interceptors/auth.interceptor.ts`)

- Keep the single-flight `refreshRequest$` and the pre-emptive refresh for an expired access token.
- Refresh on a 401 only when all of these hold: a refresh token exists, the request carried an `Authorization` header, and the URL is not an auth path or `/error`.
- Guests (no refresh token) get the error back as is. No `clearAuthToken()`, no redirect.
- Split `AuthService.clearAuthToken()` into `clearTokens()` (storage only) and keep `clearAuthToken()` as clear plus navigate. The interceptor navigates only when the retried request still gets 401 and a session existed.
- Retry at most once per request, so a refresh that keeps failing cannot loop.
- On a refresh failure, clear tokens only when the refresh request is rejected with 401 or 403. Network errors and 5xx responses keep the tokens and return the error, so the next request can try again. No redirect either way (Erik's choice, option A).

### 2. Modals (`modal.component.ts`, `modal.component.html`, `modal.component.scss`, `game.component.html`, `guesses.component.*`)

- Add `@Input() open` to `ModalComponent` and host-bind `class.open`, `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"`, plus `inert` when closed. Parent templates pass `[open]` instead of `[class.open]` and drop their own `aria-hidden`/`inert` attributes.
- Add `id="modal-title"` to the `h2` in every modal case, including the match-detail loading and error states.
- Escape: one `@HostListener('document:keydown.escape')` in `ModalComponent`, guarded by `open`, emitting `closed`. Remove the Escape branch from `guesses.component.ts` `handleKeyboardEvent` so the event is not handled twice; keep its modal guard.
- Keyboard behind overlay: add `@Input() externalModalOpen` to `GuessesComponent`, bound in `game.component.html` to `isLearnModalOpen || isMatchDetailOpen`, and return early in `handleKeyboardEvent` when it is true.
- Focus: on open, remember `document.activeElement`, focus the close button after render, restore the previous element on close.

### 3. Tests and test setup

- Commit the working-tree Karma setup: `angular.json` (karma builder, FirefoxHeadless, `karma.conf.js`), `package.json`/`package-lock.json` (`karma-firefox-launcher`), `karma.conf.js`.
- Fix the default scaffolding specs so they compile and run: rewrite `app.component.spec.ts` for the real template, and give specs the providers they need (`provideHttpClientTesting`, router, Toastr, Lucide icons, i18n) or small stubs.
- New `src/app/interceptors/auth.interceptor.spec.ts`: guest 401 returns the error with no refresh and no navigation; authenticated 401 refreshes once and retries with the new token; retry 401 clears tokens and navigates once; concurrent 401s make one refresh call.
- Extend `modal.component.spec.ts`: Escape emits `closed` only when open; `role`/`aria-modal`/label present; focus moves in and is restored.
- Extend `guesses.component.spec.ts`: a keydown with `externalModalOpen` true does not change the board.

## Files to touch

- `src/app/interceptors/auth.interceptor.ts`
- `src/app/services/auth.service.ts`
- `src/app/components/modal/modal.component.ts`, `.html`, `.scss`
- `src/app/pages/game/game.component.html`, `.ts`
- `src/app/components/guesses/guesses.component.ts`, `.html`
- `src/app/interceptors/auth.interceptor.spec.ts` (new)
- `src/app/components/modal/modal.component.spec.ts`
- `src/app/components/guesses/guesses.component.spec.ts`
- `src/app/app.component.spec.ts`
- `angular.json`, `package.json`, `package-lock.json`, `karma.conf.js`
- Task docs and the backlog row.

## Validation

- `npm test -- --watch=false` (FirefoxHeadless) green.
- `npm run build` succeeds.
- Manual check in the browser: learn modal Escape and overlay click, match-detail Escape, letters ignored behind the overlay, result modal Escape, guest play with the API returning an error (no redirect), signed-in expired token refresh.

## Risks

- Escape is listened to on `document` by the modal and on `window` by the guesses keyboard. Both fire for one keypress; the guesses Escape branch must go, or the modal closes twice.
- `clearAuthToken()` has several call sites (login, logout, guards). The split must keep logout and login redirect behaviour unchanged.
- Replacing `[class.open]` with `[open]` touches three templates; a missed binding leaves a modal stuck closed or invisible.
- Test provider setup can grow large. Use minimal stubs and do not change app code for tests.
- The spec fixes are mechanical but spread over many files; keep them separate from behaviour changes in the diff.
