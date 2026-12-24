# TASK-010 Smartphone UX and responsiveness: decisions

## Branch

`fix/smartphone-ux` from `origin/main` `b25950d`.

## Decisions (Erik's words)

- 23 Dec 2026, after the daily-play investigation closed ("i forgot i played lol"): "lest change what we will do / the translate button has it icon and the PT ou ENG out of the box in my phone / i want u to check all the responsivity of the site and make really useful on a smartphone".
- 23 Dec 2026, approving the proposed scope: "ok, i already said in a new thread to run task-010".

## Scope choices (Planner defaults, open to change)

- Drop the earlier proposed TASK-010 timezone/daily-hub-refresh scope. The daily reset works (production logs show the 5-letter daily played on Erik's account on 23 Dec 05:58-06:01, previous play on 22 Dec); history/detail times showing 3 hours ahead stay out of scope for now.
- Treat this as a full phone UX pass, not only the language button: fix the button, reclaim space on the game screen, make every screen fit and scroll cleanly at 320-430px, bring phone controls to 44px targets, compact the daily hub, tighten auth on short phones, and add safe-area/notch padding.
- Keep existing TASK-008 touch behaviour (tap cell to place cursor, no double-tap zoom, pinch zoom allowed) and TASK-007 palette unchanged.
- No API changes, no new dependencies, no production account creation during QA; signed-in layouts are checked locally with test/mocked data and Erik verifies on his phone after deploy.

## Approvals

- [x] Scope / start (Erik: "ok, i already said in a new thread to run task-010", 23 Dec 2026)
- [x] Diff before commit (Erik: "put in live", 24 Dec 2026)
- [x] Push / PR / merge / deploy (Erik: "put in live", 24 Dec 2026)
