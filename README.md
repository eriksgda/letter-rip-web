# Letter Rip — WEB

![status](https://img.shields.io/badge/status-in%20development-orange)
[![Portuguese](https://img.shields.io/badge/lang-pt-brightgreen?style=flat-square)](translations/README-ptBR.md)
![license](https://img.shields.io/badge/license-MIT-blue)

Frontend for **Letter Rip**, a multi-length Portuguese word guessing game inspired by [Termo](https://term.ooo/). Built with **Angular 19** and **SCSS**, it consumes the [Letter Rip API](https://github.com/eriksgda/letter-rip-api) and provides:

- instant free play **with or without an account**;
- daily challenges and daily bonuses;
- leaderboards, achievements and match history;
- result sharing, i18n (English / Portuguese), light/dark themes and responsive mobile/tablet layouts.

---

## Table of contents

- [Features](#features)
- [Theme](#theme)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Application architecture](#application-architecture)
  - [Routes](#routes)
  - [Authentication and refresh flow](#authentication-and-refresh-flow)
  - [Guest mode](#guest-mode)
  - [Gameplay flow](#gameplay-flow)
  - [Browser storage keys](#browser-storage-keys)
- [Components and services](#components-and-services)
- [Internationalization](#internationalization)
- [Responsive design and accessibility](#responsive-design-and-accessibility)
- [Project structure](#project-structure)
- [Scripts](#scripts)
- [Deployment notes](#deployment-notes)
- [Related repositories](#related-repositories)
- [License](#license)

---

## Features

- **Guest play** — open the game and play immediately without an account. Guest games are free mode only and are not saved.
- **Free play** — a random secret word with as many attempts as letters; active free sessions resume after reload and are preserved when starting again.
- **Daily hub** — today's 5/7/11/13-letter challenges with available / in-progress / finished states, daily bonuses and challenge number.
- **Interactive board** — physical and on-screen keyboard, tap/click the active row to place the cursor, Backspace/Delete at cursor, animated tiles and dynamic tile sizing for long words.
- **Match history** — server-side pagination, aggregate stats, guess distribution, and a clickable detail modal with color-coded guesses.
- **Leaderboards** — today / last 7 days / all-time tabs, combined/daily-length/free boards and pinned current-player row.
- **Achievements** — progress cards, unlock summary and toast notifications when new achievements are earned.
- **Account settings** — change username/password and delete account with confirmation.
- **Share result** — Web Share API with clipboard fallback, header + emoji grid + URL with readable spacing.
- **English and Portuguese UI** — JSON-based i18n with full key parity; secret words remain Portuguese (pt-BR).
- **Light and dark themes** — Coral & Paper palette, follows the device setting by default and remembers Auto / Light / Dark.
- **Responsive layout** — desktop sidebar above 1024px; top bar + hamburger drawer on phones and tablets.

---

## Theme

The app ships with light and dark variants of the **Coral & Paper** palette, defined as CSS custom properties in `src/styles/themes.scss` and mapped through `src/styles/variables.scss`.

- Default preference is `system`: it follows `prefers-color-scheme` and updates live when the device setting changes.
- The theme control lives in the sidebar/drawer footer (signed-in and guest) and in the auth page brand actions. One button cycles Auto -> Light -> Dark, showing an icon and the current mode in English or Portuguese.
- The choice is stored in `localStorage` under `letter-rip-theme` (`system`, `light`, or `dark`). Invalid stored values fall back to Auto.
- Changes made in another tab sync live through the browser `storage` event (invalid values and removals are handled safely).
- A small inline script in `src/index.html` sets `data-theme` and `meta[name="theme-color"]` before Angular loads, preventing a wrong-theme flash.
- The favicon uses the coral palette; correct (`#2F9E5B`) and present (`#D8A516`) tile colours stay the same in both themes.

---

## Tech stack

| Technology | Purpose |
|---|---|
| Angular 19 | SPA framework (standalone components, signals) |
| TypeScript 5.7 | Strict application code |
| RxJS 7.8 | HTTP and reactive state flows |
| SCSS | Component and global styling |
| Lucide Angular | Icons |
| ngx-toastr | Toast notifications |
| Jasmine + Karma | Unit test setup |

---

## Requirements

- **Node.js** `^18.19.1`, `^20.11.1` or `>= 22.0.0` (Node 22 recommended; `.nvmrc` pins 22)
- **npm**
- **Letter Rip API** running at `http://localhost:8080` (see [letter-rip-api](https://github.com/eriksgda/letter-rip-api))

---

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/eriksgda/letter-rip-web.git
cd letter-rip-web
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the API

In the API repository:

```bash
docker compose up -d
./mvnw spring-boot:run
```

### 4. Run the frontend

```bash
npm start
```

The app is available at **http://localhost:4200**.

> `/` redirects to `/signup`. Guests can start a free game with “Play without an account”. Login and signup are available from the menu.

### Production build

```bash
npm run build
```

The production bundle is written to `dist/letter-rip-web/browser`.

---

## Configuration

The API base URL comes from Angular environment files:

| File | `production` | `apiBaseUrl` | Used by |
|---|---|---|---|
| `src/environments/environment.ts` | `false` | `http://localhost:8080` | `npm start`, `npm test`, development builds |
| `src/environments/environment.production.ts` | `true` | `https://letter-rip-api-production.up.railway.app` | `npm run build` (production) |

The production build configuration in `angular.json` swaps `environment.ts` with `environment.production.ts` through `fileReplacements`. The services (game, user, leaderboard, login, signup) and `auth.interceptor.ts` read `environment.apiBaseUrl`, so no host is hardcoded in application code.

For another environment, edit the environment files and make sure the API's `CORS_ALLOWED_ORIGINS` includes the frontend origin.

---

## Application architecture

The app bootstraps standalone Angular components from `src/app/app.config.ts`, registering:

- the router;
- `HttpClient` with the `authInterceptor`;
- `ngx-toastr` notifications;
- Lucide icons.

### Routes

| Route | Component | Access |
|---|---|---|
| `/game` | `GameComponent` | Public — works for guests and authenticated players |
| `/login` | `LoginComponent` | Guests; authenticated users redirect to `/game` |
| `/signup` | `SignupComponent` | Guests; authenticated users redirect to `/game` |
| `/` | Redirect to `/signup` | Public |
| Unknown paths | Redirect to `/game` | Public |

`GameComponent` switches its internal view with `ContentFlag` (`DAILY`, `GAME`, `HISTORY`, `LEADERBOARD`, `ACHIEVEMENTS`, `SETTINGS`) instead of separate routes.

### Authentication and refresh flow

- Tokens are stored in `localStorage` (`auth-access-token`, `auth-refresh-token`) so sessions survive tab closes and browser restarts. On startup, legacy tokens still in `sessionStorage` are migrated to `localStorage` once (when missing there) and the `sessionStorage` copies are removed. `clearTokens()` removes token keys from both storages; guest and game keys stay in `sessionStorage`.
- `authInterceptor`:
  - bypasses login/register/refresh requests;
  - attaches `Authorization: Bearer <access_token>` when available;
  - refreshes tokens proactively when the access token is expired/near expiry;
  - on `401`, refreshes once and retries the request; concurrent requests share the single-flight refresh;
  - on a refresh rejected with `401`/`403`, clears tokens from both storages and redirects once to `/login` (no redirect if the session was already cleared or replaced);
  - on network or `5xx` refresh errors, keeps tokens and does not redirect so the next request can retry;
  - discards a refresh that resolves after logout or after another login replaced the session, without writing tokens back or retrying.
- `AuthService` validates JWT payload shape and numeric `exp`; malformed or exp-less tokens are treated as invalid/expired. `isAuthenticated()` and the route guards reject missing, malformed or expired tokens.
- Storage access is wrapped in try/catch so blocked browser storage does not crash login, token refresh, game start, guess submission or partial-row saving.
- Login, signup and account settings forms support Enter-key submission and prevent duplicate submissions.
- Authenticated users visiting `/login` or `/signup` are redirected to `/game` by `reverseAuthguardGuard`.

### Guest mode

When no tokens are present:

- `/game` opens directly into a **guest free game** (`GUEST_RESUME` on initial load, `GUEST_NEW` for a new game).
- The app calls only public `/game/guest/**` endpoints.
- No calls are made for status, daily challenges, history, leaderboards or achievements.
- The menu shows only New game, How to play, Sign in, Create account and language.
- The result modal hides points and history, includes a guest-progress note, and offers “Sign in to save”.
- Guest sessions use a dedicated `sessionStorage` key and partially typed rows are stored per session id.
- Signing in clears the guest session keys so guest progress is not mixed with the account.

### Gameplay flow

1. `GuessesComponent` receives a `GameLaunch`:
   - `FREE_NEW`, `FREE_RESUME`, `GUEST_NEW`, `GUEST_RESUME`, or `DAILY` with length.
2. The component starts/resumes the corresponding API session and restores submitted guesses and any partially typed row.
3. Keyboard and board input:
   - tap/click a cell in the active row to move the cursor there;
   - letters fill the current cell;
   - `Space` / arrow keys move the cursor;
   - `Backspace` clears the current filled cell, otherwise the previous cell;
   - `Delete` clears the current cell;
   - `Enter` submits the guess.
4. On submit, the API returns evaluated letters and, when finished, the final result. The result modal opens and achievements are shown as toasts.
5. Giving up confirms first, then reveals the word and finishes the session.
6. An active free session is resumed by both **Resume free play** and **New game** until it is finished/given up; a new word is only generated after that.

### Browser storage keys

| Key | Storage | Purpose |
|---|---|---|
| `auth-access-token` | `localStorage` | JWT access token (legacy `sessionStorage` copy migrated once and removed) |
| `auth-refresh-token` | `localStorage` | JWT refresh token (legacy `sessionStorage` copy migrated once and removed) |
| `letter-rip-session-id` | `sessionStorage` | Active authenticated session id |
| `letter-rip-guest-session-id` | `sessionStorage` | Active guest session id |
| `letter-rip-partial-row-<sessionId>` | `sessionStorage` | Partially typed row and cursor |
| `letter-rip-language` | `localStorage` | Selected UI language (`en` or `pt`) |
| `letter-rip-theme` | `localStorage` | Theme preference (`system`, `light`, or `dark`) |

---

## Components and services

### Components

| Component | Responsibility |
|---|---|
| `pages/game` | Main shell: content switching, history pagination/detail, leaderboards, status/daily loading, modals |
| `components/user-asidebar` | Desktop sidebar and mobile/tablet top bar + hamburger drawer; navigation, stats, theme, language, auth actions |
| `components/daily-hub` | Today header, daily cards, bonuses and free-play resume CTA |
| `components/guesses` | Game board, keyboard, cursor/edit logic, session restore, result modal and share grid |
| `components/modal` | Reusable modal: how-to-play, language, contacts, give-up confirm, result, match detail |
| `components/auth-layout` | Shared login/signup layout, guest CTA, help/language/about actions |
| `components/primary-input` | Form input with icon and password visibility toggle |
| `components/account-settings` | Profile update and account deletion |
| `components/achievements` | Achievement summary, cards and progress |

### Services

| Service | Responsibility |
|---|---|
| `game.service.ts` | Authenticated and guest game session endpoints, daily overview/start |
| `user.service.ts` | Status, paginated history, match detail, achievements, update/delete account |
| `leaderboard.service.ts` | Leaderboard query params and pagination |
| `login.service.ts` / `signup.service.ts` | Auth calls and token storage |
| `auth.service.ts` | Token storage (`localStorage` + one-time `sessionStorage` migration), JWT validation, expiry checks, username extraction, logout |
| `theme.service.ts` | Theme preference, system light/dark and cross-tab `storage` listeners, `data-theme` and `theme-color` updates |
| `interceptors/auth.interceptor.ts` | Bearer header, single-flight refresh, 401 retry and refresh rejection handling |
| `services/game/key-action.service.ts` | Keyboard key to game action mapping |
| `services/game/game-session-storage.ts` | Session/partial-row storage keys and safe `sessionStorage` helpers |
| `share.service.ts` | Share result text generation + Web Share/clipboard fallback |
| `i18n.service.ts` | Signal-based language switching and translation lookup |

---

## Internationalization

- Translations live in `src/assets/i18n/en.json` and `src/assets/i18n/pt.json`.
- Both files must keep identical keys.
- Language is auto-detected from the browser, persisted in `localStorage` (`letter-rip-language`), and can be toggled from the sidebar/drawer or auth pages.
- Secret words and dictionary validation are always Portuguese (pt-BR), independent of the UI language.

---

## Responsive design and accessibility

- **Desktop (> 1024px):** fixed 264px sidebar with brand, user card, stats and navigation.
- **Phones and tablets (<= 1024px):**
  - compact top bar with brand, avatar/guest icon and hamburger button;
  - off-canvas drawer with user/guest info, stats, all navigation, language and auth actions;
  - closes on backdrop click, Escape, or selecting an action;
  - hidden drawer uses `visibility: hidden` so its controls are not focusable while closed.
- **Phone layout (320-430px):** auth pages keep the language/theme buttons sized to their icon and label (minimum 44px) and use a compact header on short phones so the form and primary button appear sooner. Password placeholders truncate with an ellipsis beside the visibility toggle, and inputs use 16px text on small screens to avoid iOS focus zoom.
- **Game on phones:** the toolbar compacts to at most two rows, the board sizes itself to the available width and height for 5, 7, 11 and 13-letter games (internal vertical scroll and active-row scrolling stay available for very long words or short screens), and the keyboard stays pinned to the bottom with full-width rows and 44-56px high keys. Enter and Delete keep wider targets and labels.
- **Daily hub on phones:** daily cards use a compact two-column grid with tighter padding, while all states, actions and bonuses remain visible.
- **Touch behaviour:** game keys and board cells use `touch-action: manipulation` and `user-select: none` to stop double-tap zoom and text selection while keeping page pinch zoom.
- **Tap targets:** phone controls are at least 44px high, including Give up, View result, leaderboard tabs/chips, pagination, modal actions, settings save/delete/cancel, auth and drawer buttons, daily actions, the game Learn button, modal close buttons and password visibility toggles. Auth theme/language/contact buttons are at least 44x44 CSS px.
- **Modals:** hidden modals use `aria-hidden` + `inert`; open modals trap Tab/Shift+Tab focus and make background content inert until closed, restoring focus on close. On short phones modals stay within the dynamic viewport, scroll internally, stack actions full width, and long guess rows in match details scroll inside the modal.
- **Safe areas and text scaling:** `viewport-fit=cover` plus `env(safe-area-inset-*)` spacing with 0 fallbacks protects the auth page, mobile topbar, drawer, game content/keyboard area and modals on notched phones. `-webkit-text-size-adjust: 100%` / `text-size-adjust: 100%` prevent text auto-inflation; page pinch zoom remains enabled.
- **Reduced motion:** animations/transitions are disabled under `prefers-reduced-motion`.
- **Accessibility details:** labels on icon buttons, `aria-label` on board cells/keys, `aria-expanded`/`aria-controls` on the menu toggle, keyboard-accessible history cards, `aria-invalid`/`aria-describedby` with unique error IDs on login/signup/settings fields, and leaderboard period tabs linked to their `tabpanel` with `aria-controls`/`aria-labelledby`. Correct keyboard keys use a darker green token so white labels reach at least 4.5:1 contrast in both themes; correct and present tiles keep their approved colours.

---

## Project structure

```text
src/
├── app/
│   ├── components/
│   │   ├── account-settings/
│   │   ├── achievements/
│   │   ├── auth-layout/
│   │   ├── daily-hub/
│   │   ├── guesses/
│   │   ├── modal/
│   │   ├── primary-input/
│   │   └── user-asidebar/
│   ├── interceptors/        # auth.interceptor.ts
│   ├── pages/
│   │   ├── game/
│   │   ├── login/
│   │   └── signup/
│   ├── services/
│   │   ├── game/            # game.service.ts, key actions, storage keys
│   │   ├── guard/           # reverse auth guard
│   │   ├── auth.service.ts
│   │   ├── i18n.service.ts
│   │   ├── leaderboard.service.ts
│   │   ├── login.service.ts
│   │   ├── share.service.ts
│   │   ├── signup.service.ts
│   │   └── user.service.ts
│   ├── types/               # DTOs, enums and view models
│   ├── app.config.ts
│   ├── app.routes.ts
│   └── app.component.ts
├── assets/
│   ├── i18n/en.json, pt.json
│   └── logo.svg
├── styles/variables.scss
├── main.scss
└── index.html
```

---

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start dev server at `http://localhost:4200` (`ng serve`) |
| `npm run build` | Production build in `dist/letter-rip-web/browser` |
| `npm run watch` | Development build in watch mode |
| `npm test` | Run unit tests with Karma/Jasmine |
| `npx ng generate component ...` | Scaffold Angular artifacts |

---

## Deployment notes

### Vercel (free)

`vercel.json` sets the build command (`npm run build`), the output directory (`dist/letter-rip-web/browser`) and a SPA rewrite of every path to `/index.html`, so deep links like `/game` work on reload. It also sends security headers on all routes: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone and geolocation disabled) and a Content-Security-Policy allowing self, inline scripts/styles needed by Angular and the theme init, Google Fonts and the production API origin. `.nvmrc` pins Node 22.

Deploy steps:

1. Create a Vercel Hobby account with GitHub (no card) and import `eriksgda/letter-rip-web`, branch `main`. Settings come from `vercel.json`; confirm Node 22 is used.
2. Deploy and copy the production URL (`https://<project>.vercel.app`).
3. In the Railway API service (`letter-rip-api`), set `CORS_ALLOWED_ORIGINS` to the Vercel URL. Use commas with no spaces to list more than one origin; preview URLs stay blocked unless added there.
4. Verify: `/` redirects to `/signup`, unknown paths redirect to `/game`, guest play and register/login work, reloading `/game` returns the app, and the API preflight response includes `access-control-allow-origin` for the Vercel origin.

Other notes:

- Build with `npm run build` and serve the static files from `dist/letter-rip-web/browser`.
- Configure the web server to fall back to `index.html` for SPA routes (`/game`, `/login`, `/signup`).
- Point the frontend API URLs to the public API and configure `CORS_ALLOWED_ORIGINS` in the API.
- Serve over HTTPS in production (Web Share and clipboard APIs work best in secure contexts).

---

## Related repositories

- API: [letter-rip-api](https://github.com/eriksgda/letter-rip-api)

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
