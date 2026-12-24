# TASK-007 Light and dark theme with Coral & Paper palette: plan

## Approach

1. Theme tokens:
   - add a `src/styles/themes.scss` (or equivalent in `variables.scss`) with CSS custom properties for light (default `:root`) and dark (`:root[data-theme='dark']`), plus `color-scheme` on each;
   - tokens cover: background, secondary background, surface, surface hover, control background and hover, text, muted text, on-primary, primary, primary hover, secondary, accent, border, strong border, success, warning, danger, soft text tints for primary/accent/success/warning/danger, focus ring, overlay, shadows, scrollbar thumb, page background gradient, sidebar gradient, modal gradient, hero gradient, auth brand gradient, keyboard key background/hover/absent, empty and absent tile background/border/text, toast backgrounds;
   - `variables.scss` keeps the existing SCSS names (`$primary-color`, `$text-color`, ...) pointing at `var(--...)` plus radius variables, so untouched component lines switch theme automatically; add SCSS aliases for new tokens where useful.
   - keep tile constants `#2F9E5B`/`#45B873`/`#fff` (correct) and `#D8A516`/`#EFBD38`/`#2A2100` (present) in both themes.
2. `ThemeService` (`src/app/services/theme.service.ts`):
   - type `ThemePreference = 'system' | 'light' | 'dark'`, key `letter-rip-theme`, signal for preference, apply `data-theme="light" | "dark"` on `document.documentElement`, update `meta[name="theme-color"]`;
   - default `system`, resolved with `matchMedia('(prefers-color-scheme: dark)')`; listen for changes and reapply while preference is `system`;
   - `setPreference`, `cycle()` in order system -> light -> dark -> system; wrap localStorage access in try/catch like `I18nService`.
3. Early init in `src/index.html`: tiny inline script in `<head>` reading `letter-rip-theme` and `matchMedia` to set `data-theme` and `meta theme-color` before styles/app load; remove the hardcoded dark `theme-color`.
4. Theme control:
   - inject `ThemeService` in `UserAsidebarComponent` (sidebar footer next to language, visible to guests too) and `AuthLayoutComponent` (auth brand actions row);
   - one button showing icon (monitor/sun/moon) and current mode label, `(click)="theme.cycle()"`, aria-label/title from i18n; add Lucide `Sun`, `Moon`, `Monitor` icons to `app.config.ts`;
   - new i18n keys in `src/assets/i18n/en.json` and `pt.json`: `theme.label`, `theme.system`, `theme.light`, `theme.dark`, `theme.switchTo` or equivalent, with key parity.
5. Replace hardcoded colours in all style files: `src/main.scss`, `pages/game/game.component.scss`, `components/guesses/guesses.component.scss`, `components/user-asidebar/user-asidebar.component.scss`, `components/modal/modal.component.scss`, `components/daily-hub/daily-hub.component.scss`, `components/auth-layout/auth-layout.component.scss`, `components/achievements/achievements.component.scss`, `components/account-settings/account-settings.component.scss`, `components/primary-input/primary-input.component.scss`, `pages/login/login.component.scss`, `pages/signup/signup.component.scss`.
   - Replace old purple/teal glows and tints with coral/teal palette tokens or `color-mix(in srgb, var(--primary-color) N%, transparent)`.
   - Replace dark-only gradients (`#11162b`, `#0b1020`, `#1a2140`, `#121830`, `#171f3b`, `#11172d`, `#090d1c`) with theme gradient tokens.
   - Replace translucent white surfaces (`rgba(255, 255, 255, 0.025..0.12)`) with control/surface/border tokens that also work on light backgrounds.
   - Pastel text colours (`#d9d0ff`, `#c7b8ff`, `#99f6e4`, `#fde68a`, `#fca5a5`, `#86efac`, `#fecaca`, `#d1fae5`) become per-theme soft text tokens with readable contrast on light surfaces.
   - Tune danger/success/warning tinted backgrounds and borders for both themes; keep dark toasts or theme them if preferred, as long as readable.
   - Check `body` background in `main.scss` uses tokens instead of `#090d1c`.
6. Favicon: recolour `src/assets/logo.svg` fills `#4800A7` -> coral `#FF6B4A` and `#330076` -> deeper coral `#D0482F` (keep shape and black/white pixels).
7. Specs:
   - `src/app/services/theme.service.spec.ts`: default system with mocked `matchMedia` (light and dark), stored preference applied, invalid stored value falls back, `setPreference` persists and sets `data-theme` and `theme-color`, `cycle()` order, system media change updates theme only in system mode, clear storage after each test;
   - component specs for theme button in sidebar and auth layout if practical (label/icon changes after click);
   - make sure specs that instantiate the sidebar/auth layout provide `matchMedia` if the test browser needs it (Karma Firefox supports it).
8. Docs: README feature list, a short Theme section, storage keys table row `letter-rip-theme`, and pt-BR equivalent.

## Files to touch

- `src/styles/variables.scss`, new `src/styles/themes.scss`
- `src/main.scss`
- all component `.scss` files with colour literals listed above
- `src/index.html`
- `src/app/services/theme.service.ts` (new), `theme.service.spec.ts` (new)
- `src/app/components/user-asidebar/user-asidebar.component.{ts,html,scss}`
- `src/app/components/auth-layout/auth-layout.component.{ts,html,scss}`
- `src/app/app.config.ts` (Lucide icons)
- `src/assets/i18n/en.json`, `pt.json`
- `src/assets/logo.svg`
- specs for sidebar/auth layout as needed
- `README.md`, `translations/README-ptBR.md`
- `docs/tasks/TASK-007-theme-palette/*`

## Validation

- `npm test -- --watch=false` and `npm run build`.
- Grep audit for old palette literals (`#7c5cff`, `#9c8bff`, `#4f46e5`, `#2dd4bf`, `#090d1c`, `#141b32`, `124, 92, 255`, `45, 212, 191`, `246, 247, 255`, `155, 164, 199`) outside the theme tokens and tile constants; expect none left in component styles.
- Contrast spot checks for approved pairs: light text `#1D1B18` on `#F7F2E8`, muted `#6B6258` on `#F7F2E8`, white on light primary `#D0482F`, dark text `#1D1B18` on dark primary `#FF6B4A`.
- Visual check of both themes on main screens if a browser/screenshot option is available; otherwise report clearly that real-device visual check remains for Erik.
- No API repo changes, no external data touched.

## Risks

- About 470 colour literals in 12 style files: easy to miss one and get an unreadable light-mode patch. Do a file-by-file pass and finish with the grep audit above.
- Contrast: approved bright coral `#FF6B4A` with white text fails contrast; use dark text on primary in dark mode and white text on `#D0482F` in light mode. Pastel dark-mode accents need darker light-mode equivalents.
- `html` background is hardcoded in `main.scss`; if missed, overscroll or load shows old navy in light mode.
- Theme flash: relies on the inline script matching `ThemeService` logic; keep both in sync and small.
- Branch overlap with TASK-008 (`guesses.component.scss`, `main.scss`, `primary-input.component.scss`): keep TASK-007 on its own branch from `origin/main`, do not include phone-layout changes, and rebase if TASK-008 lands first.
- Inline script adds code to `index.html`; keep it dependency-free and safe if localStorage throws.
