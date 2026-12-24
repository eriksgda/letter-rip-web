# TASK-010 Smartphone UX and responsiveness: plan

## Approach

1. Branch and worktree: create `fix/smartphone-ux` from `origin/main` (`b25950d`) in `/home/eriksgda/Projects/letter-rip-web-tasks/TASK-010`; copy these task docs there. Leave `/home/eriksgda/Projects/letter-rip-web` (stale branch with untracked docs), the parked TASK-006 worktree and earlier TASK worktrees untouched.
2. Audit first with a local phone-width harness:
   - serve the built app locally and inspect at 320x568, 360x740, 390x844, 430x932 and 844x390; use mocked/local data or component stories for signed-in views (daily hub, history, leaderboard, achievements, settings) so production data is not touched;
   - capture before/after measurements for the language button, game toolbar/board/keyboard, overflow (`documentElement.scrollWidth`), and interactive control heights.
3. Language/theme buttons (`src/app/components/auth-layout/auth-layout.component.scss`, `user-asidebar.component.scss`):
   - root cause: the `@media (max-width: 900px)` `.brand-actions .icon-btn { width: 44px; height: 44px; }` overrides `.brand-actions .lang-btn { width: auto; }` because the language button also has `.icon-btn`. Make the mobile rule not force width on `.lang-btn` (e.g. `.icon-btn:not(.lang-btn)` or re-declare `.lang-btn { width: auto; min-width: 44px; padding: 0 0.7rem; }` after it), and verify computed button width >= content width + padding at 320-430px in EN/PT;
   - audit the auth action row wrapping and the drawer footer buttons for icon + label fit.
4. Game phone layout (`src/app/components/guesses/guesses.component.{ts,html,scss}`, `src/app/pages/game/game.component.scss`, `user-asidebar.component.scss`):
   - compact phone toolbar: reduce gaps/padding at <=720px, avoid 3-row wrapping at 320px (for example single-row scroll-free compact chips or hide redundant secondary chip text at narrow widths while keeping word length, tries, attempt and a 44px Give up target understandable); do not remove status information required to play;
   - reclaim vertical space: reduce gaps/padding around game-mode content, let the board scroll area take the remaining height above the keyboard, keep the keyboard at the bottom of the guesses panel;
   - make tile/gap/padding sizing responsive to both width and available height on phone widths so long-word boards fit and 5-letter boards use space well; keep internal board scroll with active-row scrollIntoView for short screens;
   - keys: keep 44-48px height, remove max-width cap or tune it so keys expand to the available row width on narrow phones, keep Enter/Delete wider and labelled; keep existing touch-action/user-select/tap-cursor behaviour;
   - if a sizing helper is added (e.g. computing compact mode/tile scale from viewport), keep it pure and unit-test it; otherwise cover behaviour via existing specs and browser measurements.
5. Phone polish across screens:
   - `primary-input.component.scss`: make placeholder truncate with ellipsis / avoid abrupt clipping beside the eye button (and consider shorter password placeholders if needed, keeping en/pt parity); ensure 16px input font remains at phone widths including settings;
   - `auth-layout.component.scss`: tighten mobile brand/header padding and gaps at short heights/widths so the form and primary button appear sooner; keep the fixed language/theme action row clean; add safe-area top/bottom padding for the auth page;
   - `daily-hub.component.scss`: compact phone cards (e.g. 2-column grid at >=360px where cards fit, tighter gaps/padding; single column under ~360px), reduce hero/bonus spacing so all four lengths and bonus are quicker to reach; keep all labels/actions readable at 320px;
   - tap targets: add phone media rules for `.give-up-btn`, `.view-result-btn`, `.period-tab`, `.board-chip`, `.pagination button`, modal actions, `.btn-save`, `.btn-delete`, `.btn-cancel` and any other small controls found so their height is >=44px at <=720px; keep spacing tidy and avoid pushing the board off-screen;
   - modals (`modal.component.scss`): ensure max-height uses the dynamic viewport, internal scroll, bottom safe-area padding, action buttons wrap/stack full width at narrow widths; ensure `.detail-guesses` scrolling stays inside the modal;
   - global/safe areas: add `viewport-fit=cover` and `-webkit-text-size-adjust: 100%` as appropriate; apply `env(safe-area-inset-top/bottom/left/right)` with fallbacks on auth main, mobile topbar, sidebar drawer panel, keyboard/guesses bottom, and modal content; keep desktop values at 0;
   - check drawer width at 320px and scroll inside the drawer with tall content.
6. Docs:
   - update `README.md` and `translations/README-ptBR.md` with a short phone layout note (phone breakpoints, 44px touch targets, safe-area support, language/theme controls sizing) if relevant to existing mobile sections.
7. Verification:
   - run `npm test -- --watch=false`, `npm run build`, `npx tsc --noEmit -p tsconfig.app.json`, `git diff --check`;
   - local browser checks at all listed viewports for every screen/state: language button containment, game layout for 5/7/11/13-letter words (mock sessions or existing local flows), control heights, overflow, modal scroll, desktop 1280px regression;
   - report measured results, what was browser-tested vs code/test-only, and any open items for Erik's real-phone check.

## Files likely to touch

- `src/app/components/auth-layout/auth-layout.component.scss`
- `src/app/components/user-asidebar/user-asidebar.component.scss`
- `src/app/pages/game/game.component.scss`
- `src/app/components/guesses/guesses.component.{html,scss,ts}` and spec if sizing/helper logic changes
- `src/app/components/primary-input/primary-input.component.scss` (+ `primary-input.component.html` if needed)
- `src/app/components/daily-hub/daily-hub.component.scss` (HTML only if compact structure needs it)
- `src/app/components/modal/modal.component.scss` (HTML only if action layout needs it)
- `src/app/components/account-settings/account-settings.component.scss` (tap targets)
- `src/app/components/achievements/achievements.component.scss` (tap targets if any)
- `src/index.html`, `src/main.scss` (viewport-fit / text-size-adjust / safe-area helpers if global)
- `src/app/pages/game/game.component.html` only if toolbar markup changes
- `src/assets/i18n/en.json`, `pt.json` only if shorter placeholders/labels are added (keep parity)
- `README.md`, `translations/README-ptBR.md`
- `docs/tasks/TASK-010-smartphone-ux/*`

## Validation

- Browser-render all screens at 320x568, 360x740, 390x844, 430x932, plus 844x390 landscape sanity and 1280x800 desktop regression.
- Measure: language button box vs content bounds at 320 and 390 in EN/PT; `.game-toolbar` height/rows; `.key` width/height; board row/tile overflow for 5/7/11/13-letter games; `scrollWidth <= clientWidth` on every screen; interactive control heights >=44px on phones; modal/drawer internal scrolling; no overlap for password placeholder/eye.
- `npm test -- --watch=false`, `npm run build`, `npx tsc --noEmit -p tsconfig.app.json`, `git diff --check`.
- No commit, push, PR, merge or deploy; Code Reviewer checks the diff first and Erik approves release.

## Risks

- Game screen changes can regress desktop or touch controls from TASK-008; guard phone-specific sizing behind the breakpoint and verify 1280px plus 5/7/11/13-letter words at phone widths.
- Phone toolbar compaction must not hide required game status or make Give up hard to find; verify with accessibility labels still present.
- `viewport-fit=cover` without correct safe-area padding could push content under the notch/home bar on iOS; use `env(..., 0px)` fallbacks and check desktop/Android values remain 0.
- Compact daily cards or auth header could squeeze translated Portuguese strings; test both languages at 320px.
- Mocked signed-in views in local QA do not prove production API data shapes beyond TypeScript types; rely on existing DTOs and note what was not browser-tested live.
