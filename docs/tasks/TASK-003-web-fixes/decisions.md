# TASK-003 Web fixes: decisions

## Branch

`fix/web-modals-interceptor`

## Decisions (Erik's words)

- TASK-003 covers the web fixes left out of TASK-002: "Web modal/accessibility fixes are a separate task (TASK-003)" (TASK-002 decisions).
- Start the task: "TASK-003 web fixes".
- Scope, test setup and docs location approved: "1. OK", "2. OK", "3. OK".
- Token storage stays out: "we can keep no". L13 remains a later task.
- The broken web specs and Karma setup are part of TASK-003: "task-003 can do this now".
- Task docs live in the web repo, backlog stays in the API repo: "3. OK".
- Refresh failure (Planner question after review): Erik chose option A, "we can go with A, like u recommend". Clear tokens only when the API rejects the refresh (401/403). On network or 5xx errors keep the tokens so the next request can retry. No redirect in either case.

## Approvals

- [x] Scope and plan (approved in chat)
- [x] Diff before commit (Code Reviewer approved; Erik: "You can commit")
- [ ] Push / PR / merge
