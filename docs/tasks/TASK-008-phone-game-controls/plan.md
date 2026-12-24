# TASK-008 Phone game controls and responsive polish: plan

## Approach

1. Board cell tap in `GuessesComponent` (`src/app/components/guesses/guesses.component.ts`, `.html`):
   - add a click handler on each cell with its row and column;
   - ignore when finished, loading, load error, submitting, or a modal is open; ignore rows other than `currentLineIndex`;
   - set `currentLetterIndex` to the tapped column and call `savePartialRow()`;
   - style the active row cells as tappable (cursor pointer) without changing tile colours.
2. Touch zoom and selection:
   - in `src/main.scss`, add `touch-action: manipulation` to `button`, `a` and `[role="button"]` (keeps pinch zoom on the page);
   - in `guesses.component.scss`, add `touch-action: manipulation`, `user-select: none` and `-webkit-user-select: none` to `.key` and `.letter-wrapper`;
   - do not change the viewport meta to disable user scaling.
3. Enter key on phones:
   - add `guesses.enterKey` (`ENTER`) to `src/assets/i18n/en.json` and `pt.json`, keeping key parity;
   - show the label next to the icon in the wide Enter key (hide on very narrow keys only if needed);
   - on phones (`max-width: 720px`), keep key height at least 44px and widen `.key-wide` for Enter/Delete.
4. Phone inputs: in `primary-input.component.scss`, set input font-size to 16px on phone widths (`max-width: 720px`) to stop iOS focus zoom; check login, signup and settings forms still look right.
5. Responsive pass: review SCSS/templates for the screens listed in scope at 320, 360, 390, 430, 768 and 1024 px widths; fix concrete overflow, clipping and tap-target problems with small CSS/template changes in the existing style.
6. Specs (`guesses.component.spec.ts`): tapping active-row cells moves the cursor and typing replaces there; taps on other rows, finished game, submitting or with a modal open do nothing; keep existing keyboard tests green.
7. Docs: add tap-to-place-cursor and phone keyboard notes to `README.md` and `translations/README-ptBR.md`.

## Files to touch

- `src/app/components/guesses/guesses.component.ts`, `.html`, `.scss`, `.spec.ts`
- `src/main.scss`
- `src/app/components/primary-input/primary-input.component.scss` (and phone input sizing if better placed globally)
- `src/assets/i18n/en.json`, `src/assets/i18n/pt.json`
- small CSS/template fixes in other components found during the responsive pass
- `README.md`, `translations/README-ptBR.md`
- `docs/tasks/TASK-008-phone-game-controls/*`

## Validation

- `npm test -- --watch=false` and `npm run build`.
- CSS/layout check at the listed widths (browser device emulation if available, otherwise CSS review; report what was not checked on a real phone).
- Manual confirmation items for Erik on his phone: tapping a cell places the cursor, double-tap on a key no longer zooms, Enter is clearly visible and submits.

## Risks

- `touch-action: manipulation` only affects elements it is set on; a double tap on other page areas may still zoom. Avoid `user-scalable=no`, which blocks accessibility zoom.
- Larger input font (16px) changes form density slightly on phones; verify auth and settings layouts.
- Tapping a cell must not break vertical scroll on the board; only a click sets the cursor, no touchmove handler is added.
- Real phone zoom and keyboard behavior cannot be fully covered by unit tests; final confirmation is on Erik's phone after deploy or local serve.
- Avoid overlapping TASK-007 theme changes: do not edit the palette or introduce theme tokens here.
