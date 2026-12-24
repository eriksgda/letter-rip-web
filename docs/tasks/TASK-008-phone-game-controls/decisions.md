# TASK-008 Phone game controls and responsive polish: decisions

## Branch

`fix/phone-game-controls`

## Decisions (Erik's words)

- Notion "Continue Later" items, 23 Dec 2026: "improve resposivit" and "improve game enter in phones".
- 23 Dec 2026: "yes it is" (confirmed "game enter" is the Enter key on the in-game keyboard), plus "in the game page i cant click in the letters to choose too, and in my phone when i click wrong in the key it zoom".
- The theme and colour change is a separate task (TASK-007) so the phone fixes can ship first.

## Planner choices (as proposed)

- Tap a cell in the active row to place the cursor, matching existing Backspace/Delete at cursor behavior.
- Use `touch-action: manipulation` on keys and controls instead of blocking pinch zoom globally.
- Give the Enter key a visible `ENTER` text label and a larger phone tap target.
- Include a small responsiveness pass on phone and tablet widths; no redesign.

## Approvals

- [x] Start (Erik asked to fix the Notion items on new branches, 23 Dec 2026)
- [x] Scope confirmation (Enter-key reading; Erik: "yes it is", 23 Dec 2026)
- [x] Diff before commit (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
- [x] Push / PR / merge (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
- [x] Deploy (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026; Vercel auto-deploys from main)
