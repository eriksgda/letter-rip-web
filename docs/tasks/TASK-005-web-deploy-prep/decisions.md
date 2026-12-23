# TASK-005 Web deploy prep: decisions

## Branch

`feat/web-deploy-prep`

## Decisions (Erik's words)

- Free hosting only: "I want a free way".
- First setup approved: "Let's do the first setup, but i can change my mind to second later". The frontend on a free static host (Vercel) was part of the approved plan.
- 23 Dec 2026, after the API went live: "Alright, let's go" to the next piece (deploy `letter-rip-web`, then set `CORS_ALLOWED_ORIGINS`).
- Host: Vercel Hobby (static, no card), deploying from GitHub `eriksgda/letter-rip-web`, branch `main`.

## Planner choices (as proposed in the plan)

- API URL moved to Angular environment files with production `fileReplacements` instead of per-service literals.
- Production API base: `https://letter-rip-api-production.up.railway.app`.
- SPA fallback and build settings committed in `vercel.json`.
- Node 22 pinned with `.nvmrc`.

## Approvals

- [x] Scope and plan (Erik: "Alright, let's go", 23 Dec 2026)
- [x] Diff before commit (Erik approved the diff, 23 Dec 2026)
- [x] Push / PR (Erik: "Finished the task-005, just need the push and pr", 23 Dec 2026)
- [x] Merge (Erik approved merge, 23 Dec 2026)
