# TASK-007 Light and dark theme with Coral & Paper palette: scope

## Goal

Add a complete light and dark mode to Letter Rip with the new Coral & Paper palette, so every screen is readable in both themes. The app follows the device's light/dark setting by default, and a menu control remembers the player's choice.

## Context

Notion "Continue Later" items (23 Dec 2026): "Add light and dark mode in letter rip" and "change colours". On 23 Dec 2026 Erik approved the Planner's recommendation "Coral & Paper": "go".

The app is dark-only today: `src/styles/variables.scss` holds 16 SCSS colour variables, and components use about 470 hardcoded colour literals (purple/teal tints, dark gradients, pastel text on dark surfaces). A light theme needs those replaced with theme-aware tokens, not only the base variables.

## Users

Everyone using the web client: signed-in players, guests, and visitors on login/signup pages.

## Approved palette

| Role | Dark | Light |
|---|---|---|
| Background | `#14110F` | `#F7F2E8` |
| Cards / surface | `#221D19` | `#FFFDF9` |
| Text | `#F8F1E6` | `#1D1B18` |
| Muted text | `#B3A695` | `#6B6258` |
| Primary (coral) | `#FF6B4A` | `#D0482F` |
| Accent (teal) | `#2A9D8F` | `#1B7F73` |

Supporting values chosen by the Planner within that palette:

| Role | Dark | Light |
|---|---|---|
| Secondary background | `#1B1714` | `#EFE7D9` |
| Surface hover | `#2C2621` | `#F5EDE1` |
| Primary hover / accent text | `#FF8A6E` | `#B93D27` |
| Border | `rgba(248, 241, 230, 0.10)` | `rgba(29, 27, 24, 0.12)` |
| Strong border | `rgba(248, 241, 230, 0.18)` | `rgba(29, 27, 24, 0.22)` |
| Text on primary | `#1D1B18` | `#FFFFFF` |

Correct tile `#2F9E5B` with white text and present tile `#D8A516` with dark text stay the same in both themes.

## In scope

- CSS custom property theme tokens for the Coral & Paper palette, with `color-scheme` per theme; map the existing SCSS variable names to these tokens.
- `ThemeService` with preference `system`, `light` or `dark`, saved in `localStorage` under `letter-rip-theme`; default `system`; listens to device light/dark changes while on `system`; invalid stored values fall back to `system`; graceful if storage is unavailable.
- Early theme init in `src/index.html` before Angular loads so the page never flashes the wrong theme; update `meta theme-color` per active theme.
- Theme control in the sidebar/drawer footer (signed-in and guest) and on auth pages (login/signup). One button cycles Auto, Light, Dark and shows an icon and the current mode; labels and accessible names in English and Portuguese; remembers the choice.
- Replace all hardcoded colours in the component styles with theme tokens: backgrounds and gradients, surfaces, borders, text, muted text, input fields, keyboard keys, tiles (empty and absent states), badges and chips, danger/success/warning boxes, modal panels and overlays, toasts, scrollbar, focus outlines, shadows, sidebar, daily hero, auth brand panel and auth shell. Old purple/teal literals (`#7c5cff`, `#4f46e5`, `#2dd4bf`, `#090d1c`, `rgba(124, 92, 255, ...)`, `rgba(45, 212, 191, ...)` and the dark-only gradients) must not remain in component styles.
- Recolour the favicon `src/assets/logo.svg` from purple to the coral palette (keep the pixel-art shape).
- Specs for `ThemeService` (default, stored preference, applying `data-theme`, system change listener, invalid value, cycle) and the theme control; existing tests stay green.
- Update `README.md` and `translations/README-ptBR.md` (theme feature, control, storage key `letter-rip-theme`).

## Acceptance criteria

- [ ] With no stored preference, the app follows the device light/dark setting and updates live when the device setting changes.
- [ ] Choosing Light or Dark applies immediately, survives reload, and overrides the device setting until the player cycles back to Auto.
- [ ] Theme control is reachable in the sidebar/drawer for guests and signed-in players and on login/signup pages, with icon, current mode text, and accessible name in English and Portuguese.
- [ ] `letter-rip-theme` is saved in `localStorage` and listed in both READMEs; invalid stored values fall back to Auto.
- [ ] No flash of the wrong theme on first load (inline init in `index.html` sets the theme before the app renders).
- [ ] All screens listed in scope look right in both themes: text, muted text, primary buttons, inputs, tiles, keyboard keys, chips, danger zones, modals, overlays and toasts are readable; text contrast for body and primary buttons meets at least 4.5:1 on their backgrounds.
- [ ] Correct `#2F9E5B` and present `#D8A516` tiles are unchanged; empty and absent tile states and keyboard keys are readable in both themes.
- [ ] No old purple/teal/dark-only literals remain in component styles or `main.scss` outside tile semantic colours and theme token definitions.
- [ ] Favicon and `meta theme-color` match the new palette.
- [ ] `npm test -- --watch=false` and `npm run build` pass. No API changes, no new dependencies, no layout redesign.

## Out of scope

- TASK-008 phone controls, touch zoom and responsiveness changes.
- Layout redesign, new fonts, new animations, custom accent colour picker, high-contrast mode.
- Server-synced per-account theme, API changes, new dependencies.
- New artwork beyond recolouring the existing favicon.
