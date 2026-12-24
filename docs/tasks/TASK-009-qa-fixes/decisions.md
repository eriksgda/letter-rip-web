# TASK-009 QA fixes: decisions

## Branch

`fix/qa-fixes` from `origin/main` `dddb479`.

## Decisions (Erik's words)

- 23 Dec 2026, after QA pass on production: "do a high test in the project, to find error and things to fix".
- 23 Dec 2026, after the prioritized QA findings: "fix".
- Earlier context: Notion item "in phones the login only remains 20min and dont refresh" (TASK-006 was parked on 23 Dec when Erik said "its my bad, login dont have a error"); QA later verified tokens live in `sessionStorage`, so closure/tab eviction logs players out. Erik's "fix" includes this finding; TASK-006's localStorage + migration approach is reused on the new `fix/qa-fixes` branch and the old parked worktree stays untouched.

## Scope choices (Planner defaults, open to change)

- Fix all verified QA findings: 2 High (login persistence, logout race), 3 Medium (stale refresh token handling, token/storage robustness, test gaps) and the verified Low items (tap targets, error accessibility, leaderboard tabs, modal focus trap, daily copy, docs drift, theme cross-tab sync, security headers/CSP, keyboard correct-key contrast).
- Add a bounded load timeout for game bootstrap requests to fix the long/infinite "Finding a secret word..." spinner seen during a production cold start; reuse the existing error + Try again screen.
- Keep the approved Coral & Paper palette values for tiles; only keyboard correct-state keys get a darker green token so small white text passes 4.5:1.
- Keep the 320px compact board/keyboard layout (internal scroll and compact key widths) out of scope; no layout redesign in this task.
- Unverified timezone findings stay out of scope until API data is inspected.

## Approvals

- [x] Scope / start (Erik: "fix", 23 Dec 2026)
- [x] Diff before commit (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
- [x] Push / PR / merge / deploy (Erik: "commit, push, pr, merge and deploy", 23 Dec 2026)
