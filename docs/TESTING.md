# Testing

Everything runs locally and in CI against throwaway services. No test talks
to production's auth, database or paid APIs.

## Kinds of test

One row per kind this project has; delete the rest. When each runs:
local before done (only the relevant ones), CI on every PR, CI with the
`ci` label and on main, after deploy, or on a schedule.

| Kind | What it catches | Command | Runs |
| --- | --- | --- | --- |
| Unit and property | logic in pure functions | `npm test` (Vitest) | local, every PR |
| Component (Astro Container API, Testing Library for islands) | server components rendering every state; island behavior | `npm test` | local, every PR |
| Island stories | islands in each state, light and dark | `npm run storybook` | local for island changes |
| End-to-end (journey tagged) | broken user journeys: search, course, explore | `npm run e2e -- search course explore` | touched specs locally; full suite before merge |
| Page screenshots | visual regressions against today's site, both looks | `SHOTS_DIR=<dir> npm run e2e -- screenshots` | local for UI changes |
| Performance budgets | page weight, LCP, CLS, TBT, TTFB | `npm run budgets` (CI); `npm run lighthouse` (local, needs the API) | budgets every PR; Lighthouse before merge of UI changes |
| Server render times | a page that renders slowly on a cache miss | `npm run build && npm run perf` (starts api-v2 in Docker) | every PR, on the self-hosted runner once one is registered (`PERF_RUNNER`) |

## The hermetic stack

The site needs only api-v2 and a course data release. Run the published
image with a release directory and a config (see docs/DEPLOYMENT.md, Local):
`docker run -d --name site-v2-api --user 1000:1000 -p 18090:8080 -v <dir>:/data ghcr.io/madgrades/api-v2:latest`,
make a site key for `http://localhost:4321` and put it in `v2/.env`, then
`npm run dev` in `v2/`. Playwright reuses that dev server
(`BASE_URL` points it elsewhere).

- Each checkout runs its own stack on a slot hashed from its path. Never
  stop a stack you did not start.
- The server accepts emulator tokens only in test or development mode with
  a demo project.
- Test builds refuse production endpoints.

## Goldens

Every real input sample in the repo has a golden: the result a careful
person would produce, checked through the whole path (recorded external
response, server, wire, client conversion). A sample that does not match
yet is a known failure with its issue. Goldens run in CI on every change.
When anything that transforms input before an external system changes,
record again what that system actually receives.

Wire conversion is tested in `v2/src/api/wire/` and the domain beside it.
Recorded api-v2 responses are not yet in the repo; when added they live
beside `wire-conversion.ts` as binary protos written by the API's golden
tests.

## Journeys

Every e2e test names the user journey it protects, from one registry
(the `@journey:<name>` tags on `test.describe` in `v2/e2e/`: search,
course, explore, language, page-width). A check fails on an untagged test or a journey with no
test.

## Flakes

Find the cause with repeat runs and wait on the real condition. No added
retries. Pick in a course filter through `v2/e2e/option-select.ts`: it waits
for the island's text box, since a click on the native select it replaces
is lost on a slow hydration (a cold `npm run dev`). A known broken spec
is marked `fixme` with a reason and an issue.

## Production checks

Read-only, as one dedicated test account that is reused. Never create
accounts or data in production.

## CI

`.github/workflows/v2.yml` runs on every PR and push to main that touches
`v2/`: `npm ci`, `npm audit` (production, high and up), typecheck, lint,
`npm test`, build, `npm run budgets`; a separate job runs `npm run perf`
on the self-hosted runner (docs/PERFORMANCE.md, "Server render check").
E2e, screenshots and Lighthouse need the API and a data release, so they
run locally before merge. Read a
failed run with `gh run view <id> --log-failed`.
