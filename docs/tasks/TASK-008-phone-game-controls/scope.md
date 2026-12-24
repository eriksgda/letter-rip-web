# TASK-008 Phone game controls and responsive polish: scope

## Goal

Make Letter Rip comfortable to play on a phone: tapping the board should choose where to type, tapping keys should never zoom the page, the Enter key should be obvious and easy to hit, and the main screens should fit phone and tablet widths without clipping or horizontal scroll.

## Context

From Erik, 23 Dec 2026, answering the Notion "Continue Later" items ("improve resposivit", "improve game enter in phones"):

- "yes it is" (the Enter key on the in-game keyboard is the "game enter" item)
- "in the game page i cant click in the letters to choose too"
- "and in my phone when i click wrong in the key it zoom"

Current code: board cells (`src/app/components/guesses/guesses.component.html`) have no click handler, so the cursor only moves with a physical keyboard (Space/arrows); phone players cannot correct a letter in the middle of a row. Keys are plain buttons without `touch-action`, so mobile browsers apply double-tap zoom on quick repeated taps. The Enter key is an icon-only button, and keys shrink to 40px high under 720px. Text inputs are 0.88rem, which makes iOS Safari zoom on focus.

## Users

Phone and tablet players, including signed-in and guest players; desktop behaviour stays the same.

## In scope

- Tap/click a board cell in the active row to move the cursor to that cell (filled or empty), then type or backspace from there. Taps on submitted rows, finished games, while submitting, or behind an open modal are ignored.
- Stop page zoom and text selection when tapping game keys and board cells: `touch-action: manipulation`, `user-select: none` and no tap highlight on those controls. Pinch zoom for the rest of the page stays available.
- Enter key on phones: visible text label `ENTER` next to the icon (new i18n key in English and Portuguese), larger touch area for Enter and Delete, and phone key height of at least 44px. Keep the existing `aria-label`.
- Phone form inputs: font size of at least 16px on small screens so iOS Safari does not zoom when a player focuses login, signup or account settings fields.
- Responsiveness pass at phone widths (320, 360, 390, 430 CSS px) and tablet widths (768, 1024 CSS px) across login/signup, daily hub, game board and keyboard, history, leaderboards, achievements, settings and modals. Fix horizontal overflow, clipped controls and unclear tap targets found. No redesign.
- Specs for cell tap cursor placement and its guards; update README and pt-BR README gameplay/mobile notes.

## Acceptance criteria

- [ ] Tapping a cell in the active row moves the cursor to that cell and typing fills or replaces from there; partial row is saved as with keyboard input.
- [ ] Tapping cells in submitted rows, after the game ends, while submitting, or while a modal is open does not move the cursor.
- [ ] Game keys and board cells use `touch-action: manipulation` and do not select text on tap; the page viewport still allows pinch zoom.
- [ ] The Enter key shows a visible `ENTER` label, has a larger touch area on phones, and all phone keys are at least 44px high.
- [ ] Phone text inputs use at least 16px font size so iOS does not auto-zoom on focus.
- [ ] No horizontal page scroll or clipped game controls at 320, 360, 390, 430, 768 and 1024 CSS px widths; board, toolbar and keyboard stay usable for 5, 7, 11 and 13-letter words.
- [ ] `npm test -- --watch=false` and `npm run build` pass; README and pt-BR README updated.
- [ ] No API change, no new dependencies, no colour/theme change.

## Out of scope

- Light/dark mode and the new colour palette (TASK-007).
- Changing game rules, scoring, API, keyboard layout beyond Enter/Delete label and sizing.
- Disabling pinch zoom globally (`user-scalable=no`).
- Full accessibility audit, new features, new visual identity.
