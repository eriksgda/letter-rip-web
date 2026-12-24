# TASK-010 Smartphone UX and responsiveness: scope

## Goal

Make Letter Rip genuinely comfortable to use on a phone: the language button fits its icon and PT/EN label inside the box, every screen is usable at phone widths without tiny or clipped controls, and the game screen makes better use of the phone screen for the board and keyboard.

## Context

On 23 Dec 2026 Erik reported on production:

- "the translate button has it icon and the PT ou ENG out of the box in my phone"
- "i want u to check all the responsivity of the site and make really useful on a smartphone"

He approved the proposed scope on 23 Dec 2026 ("ok, i already said in a new thread to run task-010").

The daily "already played" investigation is closed: Erik confirmed "i forgot i played lol", and production logs already showed the 5-letter daily was played on his account at 05:58-06:01 on 23 Dec while the 22:33 play belonged to 22 Dec. The history/detail timezone display bug (times shown 3 hours ahead) and daily hub refresh idea are dropped from this task; they can be a separate task later.

Current state on `main` (`b25950d`): TASK-008 added a first responsiveness pass at phone widths and TASK-009 added auth persistence/accessibility fixes, but hands-on at phone widths still shows:

- Login/signup language button: under `max-width: 900px`, `.brand-actions .icon-btn { width: 44px; height: 44px; }` appears after `.brand-actions .lang-btn, .theme-btn { width: auto; ... }` with equal specificity and also matches the language button (`class="icon-btn lang-btn"`), forcing it to 44px. Icon (18px) + gap + "EN/PT" + 22.4px horizontal padding do not fit in 44px border-box, so the label sits against or outside the border (more visible with iOS fonts).
- Game screen on 320x568: toolbar chips wrap into 3 rows, the board is clipped inside its scroll area, and letter keys are about 26px wide. On 390x844 there is a large empty gap between the board and the keyboard while keys remain narrow.
- Login/signup at 320px: the brand block is tall so the primary button sits below the first screen, and the password placeholder is clipped abruptly next to the show/hide eye.
- Several phone controls are below the 44px tap-target guidance: Give up pill, leaderboard period tabs and board chips, pagination buttons, settings save/delete/cancel buttons, some modal actions.
- Daily hub at <=480px stacks all four daily cards in one column, pushing the bonus panel far down.
- No safe-area padding for notched phones/home bar, and no `-webkit-text-size-adjust: 100%` guard.

## Users

Phone players (guest and signed-in) on 320-430 CSS px wide portrait screens, and phones with short screens (e.g. 320x568, 360x740, 390x844, 430x932). Desktop and tablet layouts stay as they are except where shared styles need the fix.

## In scope

### 1. Language and theme buttons

- Fix the mobile cascade bug so the auth-page language button sizes to its content (min 44x44px, comfortable horizontal padding) and the icon plus PT/EN always stays inside the border at 320-430px widths, in both languages and both themes.
- Audit the same row (How to play, theme, language, contacts) for wrapping/alignment at 320px; check the drawer's theme and language buttons keep icon + label inside their box at 320-430px.
- Keep the visible PT/EN label and existing `aria-label`/`title`.

### 2. Game screen on phones (main focus)

- Use phone vertical space better: compact the game toolbar on phone widths (currently 3 rows at 320px), remove wasted vertical gaps above the keyboard, and keep the keyboard pinned to the bottom of the visible game area with keys as wide as the screen allows.
- Keys stay at least 44px high in all states; Enter and Delete keep their wider keys and labels. Do not change the keyboard layout/order or game logic.
- Make board sizing responsive to the phone viewport (width and available height) so 5, 7, 11 and 13-letter games are playable on 320x568 and 390x844 without page scroll, zoom, clipped controls or letters overflowing tiles. Internal board scroll may stay where long words or short screens need it, but the active row must stay visible (existing scroll-into-view behaviour must keep working).
- Keep touch behaviour from TASK-008: tap active-row cell to move cursor, no double-tap zoom/text selection on keys/cells, pinch zoom still works.
- Toolbar still shows the needed status (mode/guest, word length, tries, current attempt, Give up) without crowding the board; compact/hide secondary labels on narrow phones is allowed as long as information remains understandable and Give up stays easy to hit.

### 3. All screens at phone widths

Screens: login, signup, daily hub, game (guest and signed-in, free and daily), history, leaderboard, achievements, settings, drawer, modals (learn, give up, result, match detail, contacts, language, confirm).

- No horizontal page scroll, clipped text/controls, overlapping elements or unreachable primary actions at 320, 360, 390 and 430px widths; all content can be reached by scrolling where a screen is taller than the phone.
- Make phone tap targets at least 44px high for interactive controls: Give up, view result, leaderboard period tabs, board chips, pagination, modal actions, settings save/delete/cancel-confirm, auth buttons and drawer items. Inline card click areas stay whole-card targets.
- Modals fit short phone screens (internal scrolling, actions wrap or stack full width), and the match-detail guesses strip does not cause page horizontal overflow.
- Login/signup: compact the brand/header block on short phones so the form and main button appear sooner, keep all fields/errors visible, and stop the password placeholder from being clipped abruptly beside the eye button (CSS ellipsis or shorter placeholder copy with en/pt parity).
- Daily hub: compact phone layout so the four daily cards and bonus panel are quicker to scan with less scrolling (for example a 2-column card grid where cards fit, tighter card padding); do not remove information.
- Safe-area spacing for notched phones/home bar on the auth page, mobile topbar, drawer, keyboard/result bar and modals (using `env(safe-area-inset-*)` with sensible fallbacks), plus `-webkit-text-size-adjust: 100%`.
- Add `overflow-wrap`/min-width guards where long translated labels or usernames can overflow at 320px.

### 4. Tests, verification and docs

- Add or update unit tests for any new sizing/layout logic (for example board/keyboard sizing helpers if introduced) and keep existing 133 tests green.
- Verify every screen locally at 320x568, 360x740, 390x844 and 430x932, plus landscape sanity at 844x390, using the built app and local test/mocked data for signed-in views; no production accounts, writes or data changes.
- Record what was verified in a real browser vs code/tests only (including screenshots or measurements for the language button and game screen).
- Update `README.md` and `translations/README-ptBR.md` with the phone layout/tap-target/safe-area notes if they mention mobile behaviour.

## Acceptance criteria

- [ ] On login/signup at 320-430px, the language button shows icon + PT/EN fully inside its border with normal padding, in EN and PT and both themes; its tap target is at least 44px high and wide; drawer theme/language buttons fit the same.
- [ ] Game screen at 320x568, 360x740, 390x844 and 430x932: toolbar occupies at most two compact rows, keyboard is always visible without scrolling the page, keys are at least 44px high and use available width, and board rows/tiles are not clipped or overflowing for 5, 7, 11 and 13-letter games; active row scrolls into view.
- [ ] No horizontal page scroll, clipped controls or overlapping text on login, signup, daily hub, game, history, leaderboard, achievements, settings, drawer and modals at 320, 360, 390 and 430px widths.
- [ ] Interactive controls listed in scope measure at least 44px high at phone widths.
- [ ] Login/signup show the form and primary button sooner on 320x568; password placeholder does not collide with the eye button.
- [ ] Daily hub phone layout reduces scrolling while keeping all four cards, states and bonuses.
- [ ] Modals fit and scroll internally on short phones; match-detail guesses do not cause page overflow.
- [ ] On the game screen, notch/home-bar safe-area padding is applied (with 0 fallbacks on desktop) and text auto-inflation is disabled.
- [ ] `npm test -- --watch=false`, `npm run build` and `npx tsc --noEmit -p tsconfig.app.json` pass; `git diff --check` is clean; README and pt-BR README updated; browser verification reported.
- [ ] Desktop layout (1280px) unchanged except the shared fixes; no API changes, no new dependencies, no theme/palette changes.

## Out of scope

- History/match-detail timezone display fix (3 hours ahead) and daily hub date/refresh label.
- Daily word selection, daily reset logic, game rules, scoring, API or backend changes.
- Palette, theme behaviour, fonts, new features, copy changes beyond short placeholder/mobile labels.
- Disabling pinch zoom or global text scaling.
- 320px landscape redesign (landscape is sanity-checked for no overlap/horizontal scroll only).
- Creating/modifying production accounts or data during QA; real-phone verification is Erik's after deploy.
- Commit, push, PR, merge or deploy (separate approval after diff review).
