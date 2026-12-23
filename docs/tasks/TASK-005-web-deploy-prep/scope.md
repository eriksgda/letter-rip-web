# TASK-005 Web deploy prep: scope

## Goal

Prepare `letter-rip-web` (Angular 19 SPA) to be served as a static site on Vercel Hobby (free, no card) and talk to the live API at `https://letter-rip-api-production.up.railway.app`, so Erik can import the repo and go live. The Planner then sets `CORS_ALLOWED_ORIGINS` on Railway.

Context (23 Dec 2026): the API is live on Railway (TASK-004). The frontend still hardcodes `http://localhost:8080` in its services and auth interceptor, and has no environment config or host rewrite config.

## Users

Players opening the hosted Angular app in a browser.

## Acceptance criteria

- [x] API base URL comes from Angular environment files: development `http://localhost:8080` (unchanged for local dev), production `https://letter-rip-api-production.up.railway.app`, wired through `fileReplacements` in the production build.
- [x] Services (game, user, leaderboard, login, signup) and `auth.interceptor.ts` read the base URL from the environment; no `http://localhost:8080` remains in application code.
- [x] Specs that hardcode `http://localhost:8080` use the environment value instead; `npm test -- --watch=false` passes.
- [x] `npm run build` passes and the production bundle contains `https://letter-rip-api-production.up.railway.app` and no `localhost:8080` in app code.
- [x] i18n error strings `guesses.errorBody` and `achievements.errorBody` (en + pt) no longer tell players to run the API on localhost:8080.
- [x] `vercel.json` sets build command `npm run build`, output directory `dist/letter-rip-web/browser`, and a SPA rewrite of every path to `/index.html` so deep links like `/game` work on reload.
- [x] `.nvmrc` pins Node 22 (Angular 19 supports `>= 22.0.0`).
- [x] `README.md` and `translations/README-ptBR.md` document environment files and the Vercel deploy steps.
- [x] No secrets, no new dependencies, no API repo code changes.

## Out of scope

- Creating the Vercel account and project, the live deploy itself, and updating `CORS_ALLOWED_ORIGINS` on Railway (done after merge, by Erik and the Planner).
- Custom domain, preview-deploy CORS, analytics, CI/CD, SSR.
- API changes.
