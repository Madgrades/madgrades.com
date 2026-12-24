# madgrades.com repo rules for coding agents

UW–Madison grade distributions, by course, instructor and subject.

These rules exist so a fix lands in the shared mechanism, not in one place
while the same thing is done differently elsewhere. Read
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing how data
flows. Area rules in `.claude/rules/` load when you touch those files.
Hooks in `.claude/settings.json` run the fast checks when you stop and block
edits to generated code and merged migrations. `AGENTS.md` is a symlink to
this file, for agents that read that name.

## Layout
- `v1/`: today's React single-page site, still what production serves.
- `v2/`: the new site (Astro on Node, Preact islands); everything new goes
  here. Its folders are mapped in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- `docs/`: architecture, decisions, design, testing, deployment,
  performance budgets.
- `scripts/dev/`: `check.sh` and worktree helpers.
- `.github/`: CI (`v2.yml` for v2; `prod.yml` and
  `build-and-publish.yml` for v1, which publish v1 again when edited;
  `audit.yml`), issue templates, labels.
- Generated code (listed in `.claude/protected-paths`) is gitignored. Never
  hand-edit or commit it.

## Environments
There are three: local, the public beta and production. There is no
staging.
- Local: api-v2 in Docker on port 18090 (docs/TESTING.md), then
  `npm run dev` in `v2/`. Tests
  run on the same hermetic stack (docs/TESTING.md). Nothing local reaches
  production.
- Production: madgrades.com, split between v1 (classic) and v2 (new) by
  the rollout. Every green merge to main deploys v2 to the beta and
  production by itself ("Deploying" below, docs/DEPLOYMENT.md).
- Beta: beta.madgrades.com sends visitors to madgrades.com; checks reach
  it with the staging or check cookie (docs/TESTING.md).
- No destructive SQL against production: it holds real users' data. Never
  delete users' data to simplify a change; propose a non-destructive way.
- Each worktree uses its own build output for test runs you report on.
  `scripts/dev/agent-worktree.sh` makes a worktree and prunes idle ones.
- Never run `npm ci` or `npm install` in a worktree whose `node_modules`
  is a link to a shared copy: the install replaces the link and empties
  the shared folder for every other worktree. A branch that changes
  dependencies removes the link and installs its own.

## Language rules
- typescript: `.claude/rules/typescript.md` (loads when you touch those files)

## Tracking work
- GitHub issues on `Madgrades/madgrades.com` are the only tracker: bugs, tasks,
  owner requests and ideas. No to-do lists or backlogs in the repo.
- Every task the owner asks for gets an issue before work starts. Comment
  progress and outcomes there; reference it from branches and commits
  (`Fixes #N`, `Refs #N`).
- Issue type: exactly one of Bug, Task or Feature. Labels: one or more
  `area:`, one priority, a severity for bugs, kind labels as needed, one
  `agent:` worker label. `.github/labels.tsv` lists them all.
- Priority is the commitment: `P0` drop everything (bugs within a day),
  `P1` next (bugs within a week), `P2` and `P3` are backlog, not committed.
  Severity says how bad: `S0` data exposure, account takeover, data loss or
  down for everyone; `S1` serious harm to some users or a core flow broken;
  `S2` limited harm or a workaround; `S3` minor.
- Ideas are Feature issues labeled `idea` and `needs decision`. Not
  committed; they need requirements and the owner's go first. Agents never
  pick up an `idea` issue.
- Anything that needs a human decision is a `needs decision` issue assigned
  to the owner with a recommendation in the body.
- Close an issue when the PR that fixes it merges. An issue that needs an
  owner step after the merge stays open with that step written on it.
- Only pick up issues labeled for you, or unlabeled ones handed to you.
- Never sit waiting. When blocked, comment what it waits on (label
  `waiting on owner` only when the owner must act) and start the next issue.

## Autonomy
- Decide technical calls yourself (libraries, architecture, tooling,
  schema, tests): research current authoritative sources, decide, record the
  decision and sources on the issue and in `docs/DECISIONS.md`, proceed.
- Bring to the owner only: anything that costs real money, anything that
  touches users' data, production writes outside a deploy, and steps only
  they can do. Assign the issue, label it `waiting on owner`, write one
  comment with exactly what to do and the direct link, and move on.
- Run read-only production checks yourself. Never ask the owner to check
  something you can check.
- When the owner states a rule, write it into this file or the right doc in
  the same turn, with the date. Nothing lives only in a scratchpad or local
  memory.

## Secrets
- Secrets live in GitHub Actions secrets for v1 and outside this repo for
  v2. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#secrets) lists them and how
  to make local copies.
- Never commit, print or paste a secret, and never keep the only copy in a
  file. Local copies (`.env*`, keys) are gitignored and agents do not read
  them.
- Agents use scoped cloud identities whose keys come from the secret store
  into the environment, never to disk.
- Where the site is hosted (server addresses and names, providers,
  locations, which services share a machine) stays out of this public
  repo, its issues and its PRs. Say "the production host"; hosting
  runbooks are private.

## UI rules (enforced in review)
Design work follows the checklist in [docs/DESIGN.md](docs/DESIGN.md)
("For agents doing design work").
1. Shared components first. Before writing a button, sheet, dialog, chip,
   toggle row, list row or header, search the `ui/` folder and reuse it. If
   it almost fits, extend it; do not fork a copy.
2. One mechanism per concern. Each has one module and nothing bypasses it:
   navigation and Back (one controller owns the history stack), popups (one
   overlay shell, one history entry per open popup, one Back closes one),
   page transitions, scrolling, errors shown to users (one error-copy
   module, never a raw error message), sharing, haptics, long press, the API
   client. Record each module's path in docs/ARCHITECTURE.md.
3. Back contract: every screen and popup has a row in the back-contract e2e
   spec saying where one Back lands. A new screen or popup is not done
   without one.
4. Theme tokens only. Colors, radii, shadows and fonts come from the theme.
   No literal colors or palette classes in components. Light and dark must
   both work.
5. Whole-row hit targets: a list or settings row opens or toggles when any
   part is tapped, at least 48px tall.
6. Minimal copy: one short line max under a title, no explanatory
   paragraphs, verb-first button labels, no em-dashes.
7. Accessibility: every icon-only button has an accessible label; respect
   reduced motion through the shared hook.
8. Press feedback: everything tappable gets the shared press class, or an
   explicit opt out. A convention test enforces it.
9. Translatable text only, from day one. Every user-facing string goes
   through the i18n library; one message per full sentence; plurals and
   selects in the message; numbers, dates, lists and money through one Intl
   module. A lint fails on untranslated text.
10. Every state a change touches has a screenshot baseline or a test that
    renders it: empty, loading, error, offline, partial data, long text, a
    second language, guest and signed in, feature toggles on and off.
    Screenshot UI changes at a phone viewport, light and dark, and check
    Back for any popup you touched. Also screenshot desktop at 1440px and
    about 2000px wide: layout bugs (content past the 1127px container,
    squashed charts, floating panels) only show on wide screens.
11. Match what's already there (owner, 2026-12-11). Before adding any UI,
    find the closest existing component or chart on the site and match it:
    same chart type for the same kind of data, same card, chip and type
    styles. If you deviate, say why in the PR.
12. Charts and statistics follow "Charts and statistics" and "Chart cards:
    the standard parts" in [docs/DESIGN.md](docs/DESIGN.md) (2026-12-11);
    a PR that adds or changes one ticks the checklist in
    `.github/pull_request_template.md`.
13. Forks fail CI (2026-12-12, #811). `npm run check` in `v2/` runs two
    guards for rules 1, 2 and 4:
    - `npm run duplication` (jscpd, `scripts/check-duplication.ts`) fails
      when `v2/src` has a copy-pasted block that `origin/main` doesn't, and
      prints both places. Reuse the shared code instead. There is no
      baseline file: jscpd scans main's tree each run, and a clone main
      already has may move or grow by a few lines without failing.
    - `src/shared-components.test.ts` fails when a file holds more of a
      fork than its listed count: a hand-drawn 24x24 icon outside
      `ui/icon`, a close or remove "x" outside the components that own it,
      chip or pill styles outside `ui/` and the theme, a colour literal
      outside the theme, or a breadcrumb or back link outside
      `ui/breadcrumb`. Islands draw their "x" with
      `islands/close-button`, the Preact twin of `ui/close-button`, and
      their icons with `islands/icon`, the twin of `ui/icon`. Where
      no shared component exists yet, a file
      may hold one more per `fork-allowance: #<issue>` comment naming the
      issue that removes it. Counts are lowered in sweeps; never raise one
      to make a check pass.

## Site v2 rules (2026-12-08)
- Preact only where the page is dynamic in the browser (islands in
  `v2/src/islands/`, hydrated with `client:visible` or `client:idle`);
  everything else is server-rendered Astro with no JavaScript. Astro
  components are tested with the Container API; Storybook is only for
  islands. [docs/DECISIONS.md](docs/DECISIONS.md)
- Performance budgets are enforced: LCP under 1.5 s, CLS 0, TBT under
  100 ms, Lighthouse 95+, 30 KB gzipped per island, 20 KB gzipped CSS,
  TTFB under 200 ms on a cache miss. [docs/PERFORMANCE.md](docs/PERFORMANCE.md)
- Parity with v1 is the bar: same URLs, parameters, titles, meta tags and
  features. Speed never drops a feature.
- The "clean" look is a development-only trial (`?theme=clean`); parity is
  what visitors get until the owner decides.

## File organization
- Every file has one clear purpose and is named for what it is.
- Folders group by feature, about 5 to 10 entries, no more than about 12.
  Tests sit next to the code; e2e specs group by user journey.
- About 600 lines per file is a soft limit; split along real seams.
- Before adding, moving or splitting a file, follow the `code-organization`
  skill.

## Code rules
- Make invalid states unrepresentable at every layer: sum types per variant,
  optional only for real absence, an unspecified zero enum value, no
  sentinels or boolean combinations, CHECK constraints and foreign keys in
  the database. Parse input into these types once, at the boundary.
- One shape per layer: a table, one server struct, the wire message, one
  client model, one conversion at each boundary. Persisted or configured
  data uses a schema with stable field ids, not ad-hoc JSON.
- Prefer pure functions. Effects (I/O, database, network, UI, clocks) stay
  at the edges.
- Deliver what was asked. No unrequested refactors, no defensive code for
  cases that cannot happen, no helpers with one caller. If a test seems
  wrong, say so instead of changing it.
- Readable code; comments explain why in 1 to 3 sentences.
- No panics or unwraps outside tests; return an error. Never swallow an
  error with `|| true` or an empty catch.
- One user action is one request and one transaction.
- One identity per person; everything derived from "me" follows sign-in and
  sign-out without a reload.
- Anything that costs money per call goes through the rate limiter and quota.
- Every new RPC has authorization tests.
- API changes are additive; database changes follow expand and contract.
- No old-client compatibility code while in beta: raise the minimum client
  version instead, after the new build is live.
- No new dependency without saying why in the commit body.
- Never crawl UW-Madison's catalog site; read the archived copies the
  course data pipeline keeps. Crawling loads a university server and
  gives results no one can reproduce.
- No em-dashes, including in commit messages, issues and PRs.

## Before you say "done"
`scripts/dev/check.sh` runs the fast checks in `.claude/fast-checks` for what
the branch changed; the Stop hook runs it too. They include the repo's
conventions (file length, names, em-dashes, pinned actions, secret files;
exceptions in `scripts/dev/conventions-allow.txt`) and what `.bootstrap`
says this repo must have.

Run only the checks relevant to the change: the typecheck, the unit tests
near what changed and one or two e2e specs that cover it. CI runs the rest;
fix forward if it goes red. How to run each kind of test is in
[docs/TESTING.md](docs/TESTING.md).
- TypeScript: `npm run typecheck && npx eslint . && npx vitest run && npm run build` in the app folder.
- E2e: the specs you touched plus the back-contract spec, on the hermetic stack (`npm run e2e -- <files>`).
- Tests never create accounts in production. A check that must run against
  production signs in as one dedicated test account it reuses.
- Every real input sample in the repo has a golden checked through the whole
  path (recorded input, server, wire, client conversion).
- When main goes red, the change that broke it is fixed first.
- State exactly what was verified and what was not. "Committed" is not
  "deployed".

## Merging and branches
- Work in your own worktree and branch. Before pushing, run `npm run check`
  in `v2/`: it is exactly CI's `check` job (audit, typecheck, lint, unit
  tests, build, size budgets), plus the e2e specs you touched.
- Main is protected: `check`, `End-to-end` and `Docker image` must pass,
  and PRs land only through the merge queue, which reruns them on the
  exact commit main will become. Add a green PR to the queue (`gh pr merge
  --auto`, or the GraphQL `enqueuePullRequest` mutation); never bypass a
  required check. A red check is a real problem in your PR or a CI bug to
  fix, never something to rerun until green (docs/TESTING.md, "CI
  health").
- Review before a PR enters the queue:
  - Behind a Labs flag (off by default, and off means byte-identical
    pages): green checks plus your own screenshot check, including the
    first screen. A thorough review can follow, with fixes as quick
    follow-up PRs. Still hold a Labs feature that would show students
    wrong facts until that error is fixed.
  - Everything else students see: an independent review by someone (or an
    agent) who didn't write the change, plus screenshots at phone width,
    1440px and about 2000px. Open the outbound links the change adds.
- On a conflict, merge `origin/main` into the branch, fix it, rerun the
  checks. Mechanical conflicts (goldens, message catalogs, the descriptor,
  budget lines) are regenerated, not hand-merged. Never force-push, never
  push to main directly, never merge a PR that is not yours.
- When everything is done the repo has 1 branch (`main`) and 0 open PRs. A
  branch with no PR for about 3 hours gets a PR or is deleted. Remove a
  worktree when its PR merges.

## Deploying
- Merging to main is shipping: once the merge's checks pass, the
  server puts the new site live within minutes, watches it for 10 minutes
  and rolls back on failure (docs/DEPLOYMENT.md, `deploy/site-release/`).
  So a PR must be ready for students before it enters the queue.
- api-v2 deploys separately, from its own repository, and is undone the
  same way (`deploy/api-release/`).
  Deploy the server before site code that depends on it.
- Confirm a deploy with `/version.json` (site, API and data versions;
  docs/DEPLOYMENT.md, "Versions"), then run the e2e suite against the live
  site and verify reported fixes there yourself.

## CI minutes
- Hosted runners cost money. CI runs on the self-hosted runner. Hosted
  runners only for jobs that cannot run there, by hand, never automatically.
  `audit.yml` is an exception: it takes seconds a day.
- Every PR runs the required checks; a change with nothing under `v2/`
  skips their steps and passes in seconds. Never use the `skip-checks: true`
  trailer: a required check that never runs leaves the PR unmergeable.

## Commits
- Follow [CONTRIBUTING.md](CONTRIBUTING.md): imperative summary line, a body
  that says what and why, a handful of commits per logical change.
- Generated output, `.env*` and keys stay out of git.
