# TASK-007 Light and dark theme with Coral & Paper palette: decisions

## Branch

`feat/theme-palette`

## Decisions (Erik's words)

- Notion "Continue Later" items, 23 Dec 2026: "Add light and dark mode in letter rip" and "change colours".
- 23 Dec 2026, asked which colours to use: "want a new color, which one u recommend?"
- 23 Dec 2026, after the Planner recommended Coral & Paper with the dark and light palette table and menu toggle: "go".

## Approved palette

| Role | Dark | Light |
|---|---|---|
| Background | `#14110F` | `#F7F2E8` |
| Cards / surface | `#221D19` | `#FFFDF9` |
| Text | `#F8F1E6` | `#1D1B18` |
| Muted text | `#B3A695` | `#6B6258` |
| Primary (coral) | `#FF6B4A` | `#D0482F` |
| Accent (teal) | `#2A9D8F` | `#1B7F73` |

Tile colours stay: correct `#2F9E5B`, present `#D8A516`.

## Planner choices (as proposed and approved in chat)

- Theme control in the menu (sidebar/drawer) and auth pages, follows the device light/dark setting by default, remembers the explicit choice.
- Implementation uses CSS custom property tokens plus a ThemeService; existing SCSS variables map to tokens so components switch theme without layout changes.
- Supporting shades (borders, hover, secondary background, text on primary) derived from the approved palette; final hex values listed in scope.md.
- Favicon recoloured to coral to match.

## Approvals

- [x] Palette and theme behaviour (Erik: "go", 23 Dec 2026)
- [x] Diff before commit (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
- [x] Push / PR / merge (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
- [x] Deploy (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026; Vercel auto-deploys from main)
