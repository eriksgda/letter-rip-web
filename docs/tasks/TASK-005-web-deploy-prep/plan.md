# TASK-005 Web deploy prep: plan

## Approach

1. Environment files:
   - `src/environments/environment.ts`: `{ production: false, apiBaseUrl: "http://localhost:8080" }`
   - `src/environments/environment.production.ts`: `{ production: true, apiBaseUrl: "https://letter-rip-api-production.up.railway.app" }`
2. `angular.json`: in the `production` build configuration add `fileReplacements` replacing `src/environments/environment.ts` with `src/environments/environment.production.ts`. `ng serve` and the test builder keep the development file.
3. Replace the hardcoded URLs with `environment.apiBaseUrl`:
   - `src/app/services/game/game.service.ts`
   - `src/app/services/user.service.ts`
   - `src/app/services/leaderboard.service.ts`
   - `src/app/services/login.service.ts`
   - `src/app/services/signup.service.ts`
   - `src/app/interceptors/auth.interceptor.ts`
   Update specs that hardcode `http://localhost:8080` (`auth.interceptor.spec.ts`, `guesses.component.spec.ts`) to use `environment.apiBaseUrl`.
4. i18n copy: `guesses.errorBody` and `achievements.errorBody` in `src/assets/i18n/en.json` and `src/assets/i18n/pt.json` become host-neutral, for example `Make sure the API is running and try again.` / `Verifique se a API está rodando e tente novamente.` Keep the keys; check no spec asserts the old text.
5. Vercel static config:
   - `vercel.json`: build command `npm run build`, output directory `dist/letter-rip-web/browser`, rewrite `/(.*)` to `/index.html`.
   - `.nvmrc` containing `22`.
6. Docs: `README.md` Configuration and Deployment notes sections and their `translations/README-ptBR.md` equivalents: environment files, Vercel steps (import repo, settings from `vercel.json`, Node 22, SPA rewrite), and the CORS note (`CORS_ALLOWED_ORIGINS` on the Railway API must include the Vercel URL; comma-separated with no spaces).

## Files to change

- `src/environments/environment.ts` (new), `src/environments/environment.production.ts` (new)
- `angular.json`
- `src/app/services/game/game.service.ts`, `user.service.ts`, `leaderboard.service.ts`, `login.service.ts`, `signup.service.ts`
- `src/app/interceptors/auth.interceptor.ts`, `auth.interceptor.spec.ts`
- `src/app/components/guesses/guesses.component.spec.ts`
- `src/assets/i18n/en.json`, `src/assets/i18n/pt.json`
- `vercel.json` (new), `.nvmrc` (new)
- `README.md`, `translations/README-ptBR.md`
- `docs/tasks/TASK-005-web-deploy-prep/*` (this task)

## Deploy steps (after merge to `main`)

1. Erik creates a free Vercel account with GitHub (Hobby, no card) and imports `eriksgda/letter-rip-web`, branch `main`. `vercel.json` supplies the build command and output directory, so defaults should match; confirm Node 22.
2. Deploy returns the production URL `https://<project>.vercel.app`.
3. Planner sets `CORS_ALLOWED_ORIGINS=https://<project>.vercel.app` on the Railway API service `letter-rip-api` via Railway MCP.
4. Verify: `/` redirects to `/game`; guest start works from the browser; register and login work; reloading `/game` returns the app; API preflight with the Vercel Origin returns `access-control-allow-origin`; no console CORS errors.
5. Preview URLs stay blocked by CORS unless added to `CORS_ALLOWED_ORIGINS` (comma-separated, no spaces).

## Tests and validation

- `npm run build` (production configuration) and check the output: Railway API URL present in `main-*.js`, `localhost:8080` absent from app code and i18n assets.
- `npm test -- --watch=false`.

## Risks

- Angular 19 needs Node 18/20/22; `.nvmrc` pins 22, which matches Vercel's current default Node line. If Vercel ignores `.nvmrc`, set Node 22 in the project settings.
- SPA rewrites rely on Vercel serving existing static files first; verify a JS/CSS asset loads and a `/game` reload works after deploy.
- CORS matches origins exactly: scheme, host, port and trailing slash all matter.
- The API sleeps after idle on Railway Free; the first request to a sleeping API can take several seconds, and guest games in progress are lost (known TASK-004 behaviour).
