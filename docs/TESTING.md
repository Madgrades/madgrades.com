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
| End-to-end (journey tagged) | broken user journeys: search, course, explore, crawlers, language, page width | `npm run build && npm run e2e:hermetic` (hermetic stack, below); `npm run e2e -- search course` against a dev server | touched specs locally; full suite every PR and on main (CI `e2e` job) |
| Page screenshots | visual regressions against today's site, both looks | `SHOTS_DIR=<dir> npm run e2e -- screenshots` | local for UI changes |
| Performance budgets | page weight, LCP, CLS, TBT, TTFB | `npm run budgets` (CI); `npm run lighthouse` (local, needs the API) | budgets every PR; Lighthouse before merge of UI changes |
| Server render times | a page that renders slowly on a cache miss | `npm run build && npm run perf` (starts api-v2 in Docker) | every PR, on the self-hosted runner once one is registered (`PERF_RUNNER`) |
| Outbound links | links to other sites that answer 4xx (403 aside), 5xx or nothing, on about 200 sampled live pages with every Labs experiment on; never requests guide.wisc.edu | `node scripts/link-check.ts [--pages 20]` (one request a second) | by hand on a hosted runner (`.github/workflows/outbound-links.yml`; daily once the self-hosted runner is registered), which opens or updates the "Dead outbound links" issue and closes it once all pass |

## The hermetic stack

`npm run build && npm run e2e:hermetic` (`v2/scripts/e2e.ts`) is what CI
runs, and it runs the same way locally (needs Docker):

- api-v2 from the image pinned by digest in `scripts/e2e.ts`
  (`E2E_API_IMAGE` overrides it), in its own container on a free port, with
  its own `api.sqlite` and `course_data { no_updates {} }`, serving
  `e2e/fixture/course-db.sqlite.gz` after checking its SHA-256. It never
  asks GitHub for a release.
- A site key for the run's origin, made with `site-key create` as
  `scripts/perf.ts` does (both use `scripts/api-v2.ts`), and the site's
  rate limit lifted, since every test is a visitor from one address.
- The production build (`node dist/server/start.mjs`), started by
  Playwright, with `ANALYTICS=off` and no `GA4_ID`, AdSense client or
  UptimeRobot key, whatever the shell or `v2/.env` has.
- A feature-flag key made for the run (`MADGRADES_FLAG_KEY`), which
  `e2e/flags.spec.ts` signs owner cookies and links with, and no kill
  switch. That spec also loads the key pages with every flag off and
  every flag on; it skips against a deployed site, whose key it never has.
- Chromium resolves no host but 127.0.0.1 and localhost
  (`--host-resolver-rules`), so a request to anything else fails at once.
  The beta and production are never called.

Arguments go to Playwright: `npm run e2e:hermetic -- --project=phone
course`. The run stops only the container it started.

`npm run e2e` alone reuses a dev server (`npm run dev` with a local api-v2,
see docs/DEPLOYMENT.md, Local) or `BASE_URL`, such as the beta after a
deploy.

- Each checkout runs its own stack on its own ports. Never stop a stack you
  did not start.
- Test builds refuse production endpoints.

## The fixture

`v2/e2e/fixture/course-db.sqlite.gz` is course-db's end-to-end fixture
(Madgrades/madgrades-course-db, `fixture/README.md`): course-data cut down
to about 80 listed courses, each whole, and built exactly as a release, so
it has every table and the `mv_schema` version api-v2 checks at startup,
and the courses keep their release IDs, legacy IDs and codes. The specs
name these courses: COMP SCI 577 (`gxsj`, v1 and v2 IDs, Marc Renault),
MATH 340 (`gmup`), ENVIR ST 402 (a long title), PHYSICS 104 (`kxsx`) with
GAGE BONNER, PSYCH 202, POLI SCI 365 and E C E 252 (cross-listed), LAW 821
(renamed), MATH courses for the subject filter, 17 courses over the explore
page's default minimums (two pages), and small courses that make
"introduction" and "chemistry" page in search. Instructors with and
without grades and typo searches come with them.

Refresh it when api-v2 needs a newer schema (it refuses an older
`mv_schema`) or a spec needs a course it lacks:

1. Add any course to course-db's `fixture/courses.txt` (a course-db PR).
2. Get the fixture: the `course-db-fixture.sqlite.gz` asset of the course-db
   release with that change, or build it from a course-db checkout with
   `java -jar target/madgrades-course-db.jar fixture --database
   <export>.sqlite -o course-db-fixture.sqlite` and `gzip -9n` it.
3. Copy it to `v2/e2e/fixture/course-db.sqlite.gz`, then
   `sha256sum course-db.sqlite.gz > course-db.sqlite.gz.sha256` in that
   folder.
4. Bump `pinnedImage` in `scripts/e2e.ts` to an api-v2 digest that reads
   that schema, run `npm run e2e:hermetic`, and fix the specs in the same
   PR.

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
course, explore, language, page-width, ai, home, flags). A check fails on an untagged test or a journey with no
test.

## Flakes

Find the cause with repeat runs and wait on the real condition. No added
retries. Pick in a course filter through `v2/e2e/option-select.ts`: it waits
for the island's text box, since a click on the native select it replaces
is lost on a slow hydration (a cold `npm run dev`). A known broken spec
is marked `fixme` with a reason and an issue.

## Checks against the beta

The beta sends its visitors to madgrades.com: every request answers 302 to
the same page there with `variant=new`, which opts them in to the new
variant (Madgrades/dockerfiles, `moved_site` in `caddy/Caddyfile`). It
still serves, as before, any request with either cookie:

- `mg_staging=1`, the staging cookie. People set it by visiting
  `https://beta.madgrades.com/?staging=1` once (it lasts a year) and clear
  it with `https://beta.madgrades.com/?staging=0`.
- `madgrades_check`, the check cookie below, with any value.

`/robots.txt` and `/healthz` always answer on the beta itself. Since the
answer depends on cookies, beta pages are no longer kept by Cloudflare.

Every automated run against a deployed site (Playwright with `BASE_URL`,
`npm run check-examples`, `npm run lighthouse`, `npm run url-parity`, a
load script) sends the staging cookie, so it tests the beta and not
madgrades.com, and the check key, so its pages never spend real visitors'
API budget. The API limits the site key per network, and our machines
share theirs with people: on 2026-12-11 a check at 3 pages a second from a
home network gave a person on the same network "Slow down" on the beta.

- The key is `MADGRADES_CHECK_KEY` in the beta's `.env`, read by api-v2.
  Agents keep a copy in `~/.config/madgrades/check-key` (mode 600), or set
  `MADGRADES_CHECK_KEY` in the shell; never print it or commit it.
- Send it in the `madgrades_check` cookie. The site forwards it to the API
  as `madgrades-check`, and the API counts the run's calls in one bucket
  for all checks, the size of one network's. A wrong or missing key is an
  ordinary visitor.
- `scripts/check-identity.ts` does both: `checkHeaders()` for `fetch`,
  `checkCookies(baseUrl)` for a browser, and `stagingCookieHeader` alone
  for a tool that sends its headers to every host (Lighthouse).
  `playwright.config.ts` and the scripts above use it; a new script that
  loads a deployed site's pages must too. Without a check key a run sends
  `madgrades_check=agent`.
- The check cookie also marks the run as ours on madgrades.com: Caddy logs
  that it was there (never its value) and the rollout report leaves those
  requests out (Madgrades/dockerfiles README, "Our own traffic", 2026-12-12).
  Any agent or one-off script that loads madgrades.com or the beta sends it,
  with the key or with `agent`.
- A run that tests the visitors' limit itself (how fast one visitor may
  go) leaves the cookie off on purpose, keeps it short, and says so.
- Cloudflare may answer a static file from its cache, which reaches
  neither the site nor the API; add a query parameter the site ignores
  (`?fresh=...`) to make each URL new.

## Production checks

Read-only, as one dedicated test account that is reused. Never create
accounts or data in production.

## CI

`.github/workflows/v2.yml` runs on every pull request, every merge queue
entry and every push to main. `check`, `End-to-end` and `Docker image` are
required checks on main, so each runs on every change and reports a
result: a change with nothing under `v2/` (docs, v1) skips their steps
through `.github/actions/v2-changed` and passes in seconds. A path filter
on the whole workflow, or the `skip-checks: true` trailer, leaves a
required check pending and the pull request unmergeable.

- `check`: `npm ci`, then `npm run check`: `npm audit` (production, high
  and up), typecheck, lint, `npm test`, build, `npm run budgets`. Run
  `npm run check` in `v2/` before pushing; it is exactly the CI job.
- `e2e`: the whole Playwright suite, desktop and Pixel 7, sharded across 6
  parallel `e2e-shard` jobs (`npm run e2e:hermetic -- --shard=i/6`, 15-minute
  timeout per shard) on GitHub-hosted runners (free for this public
  repository; docs/DECISIONS.md), summarized by one required `End-to-end`
  aggregator job. Playwright's browsers are cached by version, and
  third-party Microsoft/Azure apt lists are removed before `apt-get update`
  so hosted-runner apt flakes cannot block the install. A failed shard
  uploads its HTML report and traces as `playwright-report-shard-<i>`:
  download it and run `npx playwright show-report` or `npx playwright
  show-trace <trace.zip>`.
- `docker`: builds and boots the image; main pushes it, and moves `latest`
  unless a newer commit on main changes v2 and so moves it itself.
- `perf`: `npm run perf` on the self-hosted runner (docs/PERFORMANCE.md,
  "Server render check"). Not required.

`.github/workflows/audit.yml` runs `npm audit` (every dependency, high and
up) on v2's lockfile daily and when it changes; v1's findings are in #988.
It is never a
required check, so a new advisory cannot stop unrelated merges through it.

A newer push to a pull request cancels its older run. Main and merge queue
runs are never cancelled, so every commit on main gets a full result.

### CI health

A red check means the change is wrong, nothing else. When one is red for
any other reason, that is a bug in CI: fix it at the cause (a Bug issue
labelled `area: testing` if not now), never by rerunning until
green. Sort each failure into one of these:

| Kind | How it shows | What to do |
| --- | --- | --- |
| Real bug | fails the same way on every run of the commit; the diff explains it | fix the change |
| Flaky test | passes on a rerun of the same commit, or fails in a test the diff does not touch | reproduce with `--repeat-each=20`, wait on the real condition (an island's ready mark, not hydration), file an issue |
| Infrastructure | fails before any test (apt, npm registry, GHCR, the runner) | retry inside that step only, with a warning annotation, as the apt install does |
| Budget | `✘` in `npm run budgets` | split or trim (docs/PERFORMANCE.md); `⚠` at 90% is the warning to act on before it trips |
| Stale on main | a golden or budget fails on main and on every open pull request alike | fix main first; the merge queue keeps it from happening |

Spot flaky tests: `gh run list -w v2 --json databaseId,attempt,conclusion,headSha`
shows runs that needed a second attempt (`attempt` over 1); `gh run view
<id> --attempt 1 --log-failed` shows what failed the first time. The same
test failing across unrelated pull requests is flaky, not broken.

Known flakes fixed on 2026-12-11: the compare picker test clicked before
the island listened (it waits for `dialog[data-ready]`), and CLS cold
loads failed about 1 run in 100 because Chromium painted a half-parsed
page on a busy CPU (first paint now waits for the page, docs/DECISIONS.md).
CLS failures name each shifted element and its time.

Screenshots and Lighthouse run locally before merge. `npm run
check-examples` checks the home page's search examples against
madgrades.com only, since their ranking needs the whole catalogue. Read a failed run with
`gh run view <id> --log-failed`.
