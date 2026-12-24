# Deploying madgrades.com

## Environments

- Local: api-v2 in Docker (`ghcr.io/madgrades/api-v2`) serving a course
  data release on port 18090, and `npm run dev` in `v2/` on port 4321. The
  site key for `http://localhost:4321` lives only in the gitignored
  `v2/.env` (template: `v2/.env.example`).
- Production today: v1, built by `.github/workflows/prod.yml` and published
  to Surge, behind Cloudflare at madgrades.com. `build-and-publish.yml`
  also publishes a v1 image to GHCR.
- Production for v2: the `v2/Dockerfile` image (Astro's Node server,
  distroless, non-root, port 8080) on the production stack beside api-v2,
  serving madgrades.com's new variant during the rollout ("The v2 rollout
  on madgrades.com" below).
- Beta for v2: https://beta.madgrades.com, a separately pinned v2 release
  (site-v2 beside its own api-v2). Search engines are asked not to index
  it. There is no other staging environment; the beta is where a new v2
  build runs first. Since madgrades.com serves v2 through the rollout, the
  beta sends its visitors there (below).

Hosting runbooks (servers, proxies, DNS and TLS settings, where secrets
are kept) live in a private ops repo.

## Public beta (`beta.madgrades.com`)

The beta runs the site-v2 and api-v2 images pinned by digest in
Madgrades/dockerfiles, so updating it is a one-line digest pin. Its server
gets `SITE_ORIGIN: https://beta.madgrades.com`, a `SITE_KEY` made with
`madgrades-api site-key create --origin https://beta.madgrades.com`,
`API_URL`, `TRUSTED_PROXY: "true"`, and production's analytics and
AdSense IDs, so beta traffic counts with madgrades.com's.

**Visitors go to madgrades.com.** The beta's front door answers each
request with a 302 (not 301, which browsers keep) to the same path and
query on `https://madgrades.com`, adding `variant=new`, so the rollout's
front door records the choice and serves the new variant, and
`utm_source=beta` when the query has no `utm_source`. It serves the beta
as before to a request with the staging cookie (`mg_staging=1`, set by
`?staging=1` and cleared by `?staging=0`) or the check cookie; our checks
send both (docs/TESTING.md, "Checks against the beta"). `/robots.txt`,
`/healthz` and requests from inside the stack always answer on the beta.
It is `MADGRADES_SITE_MOVED_TO` in Madgrades/dockerfiles'
`compose.beta.yml`; removing it ends the redirect.

**The beta banner.** When the server's `SITE_ORIGIN` is
`https://beta.madgrades.com` (or with `?beta=1` on a server whose
`SITE_ORIGIN` is localhost or 127.0.0.1, or a dev build), v2
server-renders `BetaBanner` with zero JS and zero CLS, linking back to the
same path on `https://madgrades.com` with `?variant=classic` and
`mailto:hello@madgrades.com`, and emits
`<meta name="robots" content="noindex" />`. `madgrades.com` renders no beta
chrome. On v1, `BetaPreviewSeam` invites visitors to try the new variant on
the same page (`?variant=new`, so the front door remembers the choice); it
hides for visitors who already chose new and can be dismissed via
`localStorage`. Production never links to beta.madgrades.com. The seam is
on while `BETA_INVITE_ENABLED` in `v1/src/config/betaInvite.js` is `true`;
merging a change to it on `main` redeploys v1.

## Resources

| Resource | What | Managed by |
| --- | --- | --- |
| Surge project | v1's static hosting | `prod.yml` |
| GHCR `madgrades/madgrades.com` | v1 image | `build-and-publish.yml` |
| GHCR `madgrades/site-v2` | v2 image | the `v2` workflow |
| Cloudflare zone madgrades.com | DNS, TLS, page cache | the owner, by hand |
| v2 beta | site-v2 and api-v2, pinned by digest | Madgrades/dockerfiles |

## Configuration

Every variable site-v2 and api-v2 read, by class (#670). Values never go
in this repo, a chat or a log; this lists names only.

- **Required:** the service refuses to start without it and names it.
- **Feature:** optional in dev and tests, required where `MADGRADES_ENV`
  is `beta` or `production`: site-v2 exits at startup naming each missing
  one (`v2/src/site/readiness/features.ts`). Without one, a page quietly
  degrades, such as the uptime badge reading Unknown.
- **Optional:** has a default or is off on purpose.

`MADGRADES_ENV` is pinned per environment in Madgrades/dockerfiles
(`compose.beta.yml`, `compose.production.yml`), not in a host's `.env`, so
no host can leave it out. "Stack" below means the value comes from that
repo's `compose.yml`; ".env" means the host's `.env`, which the deployer
checks against `env-schema.txt` there before every deploy.

### site-v2

| Variable | Class | Where it lives |
| --- | --- | --- |
| `MADGRADES_ENV` | Optional (`dev`; the stack pins `beta` or `production`) | stack, per environment |
| `API_URL` | Required | stack (from `MADGRADES_API_HOST`) |
| `SITE_KEY` | Required | .env |
| `SITE_ORIGIN` | Required | stack (from `MADGRADES_SITE_HOST` or `MADGRADES_SPLIT_HOST`) |
| `UPTIME_ROBOT_API_KEY` | Feature | .env |
| `GA4_ID` | Feature (unless `ANALYTICS=off`) | stack (production's ID by default; .env may override) |
| `ADSENSE_CLIENT`, `ADSENSE_SEARCH_SLOT` | Feature | stack |
| `TRUSTED_PROXY` | Optional (`false`; the stack sets `true`) | stack |
| `UPTIME_ROBOT_MONITOR_ID` | Optional (the API monitor) | default |
| `ANALYTICS` | Optional (`gtag`) | stack |
| `WEB_VITALS_SAMPLE` | Optional (0.2) | stack |
| `SNOWFALL_DEFAULT_ON` | Optional (`false`) | .env |
| `MADGRADES_FLAG_KEY` | Feature: signs the owner's feature-flag cookie and links, 32 characters or more (docs/FEATURE-FLAGS.md) | .env |
| `MADGRADES_FLAGS_OFF` | Optional: the feature-flag kill switch, flag names or `*` | .env |
| `SITE_WORKERS` | Optional (1): Node workers sharing the port, 1 to 8 (`v2/src/site/worker-pool.ts`) | stack (production pins 2) |
| `HOST`, `PORT`, `NODE_ENV` | Optional | `v2/Dockerfile` |
| `PUBLIC_GIT_REV` | Optional, at build time | the `v2` workflow |
| `E2E_HERMETIC` | Tests only | `v2/scripts/e2e.ts` |

### api-v2

api-v2 reads its settings from a textproto file and only its secrets from
the environment (Madgrades/api.madgrades.com, `v2/src/config.rs`). Its own
production switch is the file's `base_uri`: over https it refuses to start
without the GitHub app and the cookie key.

| Variable | Class | Where it lives |
| --- | --- | --- |
| `MADGRADES_CONFIG` | Required in a stack (without it, local defaults) | stack |
| `MADGRADES_GITHUB_CLIENT_SECRET` | Required with `github_app` (the public config) | .env |
| `MADGRADES_COOKIE_KEY` | Required when `base_uri` is https (the public config) | .env |
| `MADGRADES_CHECK_KEY` | Optional: our checks' own rate-limit bucket | .env (beta) |
| `MADGRADES_GITHUB_TOKEN` | Optional: a higher GitHub rate limit for data checks | .env |
| `MADGRADES_ADDR` and the other retired variables | Refused: setting one stops the server | none |
| `MADGRADES_BUDGET_DB` | Tests only | none |

### Checks around a deploy

- Before: the deployer checks the host's `.env` against
  `env-schema.txt` in Madgrades/dockerfiles: every required and feature
  variable its profiles need is set, and every name in `.env` is listed
  there. Both environments are checked against the same list, so a key
  added to one and not the other fails the deploy until it is listed, and
  the differences allowed between them are the list's optional entries and
  its per-profile conditions. A failed check keeps the old containers and
  names the variables, never their values.
- Startup: a beta or production site-v2 missing a feature exits, so its
  container never turns healthy and the old one keeps serving.
- After: on beta and production the deployer reads the site's `/readyz`
  (each feature as configured, off, missing or degraded, 503 unless ready)
  and the home page, and fails loudly on a degraded state such as the
  Unknown uptime badge.

## Secrets

v1's secrets live in GitHub Actions secrets. v2's are kept outside this
repo (see the private ops repo). Never commit them, paste them into chats
or logs, or keep the only copy in a file.

| Secret | Becomes | Read by |
| --- | --- | --- |
| `SITE_KEY` | api-v2 site key bound to the site's origin | v2 server (environment) |
| `UPTIME_ROBOT_API_KEY` | read-only monitor key for the footer badge | v2 server (feature: required on beta and production) |
| `MADGRADES_FLAG_KEY` | signs the owner's feature-flag cookie and `/flags` links (docs/FEATURE-FLAGS.md); made on the host with `openssl rand -base64 48` straight into `.env` | v2 server (feature: required on beta and production) |
| `UPTIME_ROBOT_MONITOR_ID` | the API monitor the footer badge reads (not secret; defaults to the production API monitor) | v2 server (optional) |
| `ENV_FILE`, `SURGE_LOGIN`, `SURGE_TOKEN` | v1 build settings and Surge deploy | `prod.yml` |
| `PUBLISHING_GITHUB_USERNAME`, `PUBLISHING_GITHUB_TOKEN` | GHCR push | `build-and-publish.yml` |

The v2 server reads all settings at run time (Astro `astro:env` with secret
access), so one image runs in any environment. A local site key is made
with `madgrades-api site-key create --origin http://localhost:4321` against
a local api-v2 and written straight into `v2/.env`, never printed.

### Agent identities

Agents have no production credentials. They build and test locally and
open PRs; a merge to main is what deploys the site (below).

## Deploying

Merging to main is shipping: every merge reaches madgrades.com within a
few minutes, so a change is ready for students before it enters the merge
queue. Ship each change as it lands; holding finished work back to deploy
it in a batch only delays it.

- v1: merging a change under `v1/` to main runs `prod.yml`.
- v2: the `v2` workflow publishes `ghcr.io/madgrades/site-v2:latest` from
  main once check, End-to-end and Docker image pass. Within a minute the
  server's release service (`deploy/site-release/`) starts the new image
  beside the live one, loads a few pages from it, swaps it in and watches it
  for 10 minutes. It puts the last good image back by itself when the site
  stops being healthy or its 5xx rate rises.
- The merge queue's run checks the exact commit main fast-forwards to and
  pushes its image (`sha-<commit>`), so main's run skips check and
  End-to-end and publishes that image (the `Merge queue result` job). A merge
  is live a few minutes later. A commit
  that reaches main any other way is checked and built in full first.
- During the swap the old container finishes its requests in flight on
  SIGTERM, and Caddy holds new ones for up to 10 seconds until the new
  container answers.
- api-v2 is released separately, from its own repository's
  `api-v2:latest`, by `deploy/api-release/`. It first proves on a copy of
  the database that the release can be undone, then watches it as the
  site's service does. The two take turns. Deploy the API before site code
  that depends on it.
- After a deploy: check main's latest completed CI run, run the e2e suite
  with `BASE_URL` set to the live site, verify reported fixes there.

## Rolling back

v1: revert the merge on main; `prod.yml` redeploys. v2: automatic after a
failed release (above). The failed image is not tried again, so follow up with
a fix or a revert on main; a revert is also how to undo a release by hand.

## Database backups

The site stores no data. Course data releases belong to the API
(`Madgrades/api-data` publishes them).

## Versions

The v2 server reports its commit in the footer's revision badge
(`PUBLIC_GIT_REV`, set at build), and `/version.json` reports what a site
serves: `{"dataVersion", "apiRevision", "siteRevision"}`, the course-db
release, the api-v2 commit and the site commit (503 while api-v2 doesn't
answer). Use it to confirm a deploy rather than guessing from timing.
On madgrades.com a plain request may get the classic v1 app, which has no
`/version.json`; ask for the new variant with `?variant=new` or the
`mg_variant=new` cookie, and send the check cookie (`madgrades_check`,
docs/TESTING.md) so the check isn't counted as a visitor.

Fingerprinted assets under `/_astro/` are immutable for a year. HTML is revalidated by browsers every time and, for
English pages on the beta, kept by Cloudflare for five minutes (see "Edge
cache").

## Edge cache

Approved by the owner for the v2 preview host only (2026-12-08, #240),
first staging.madgrades.com and now beta.madgrades.com. Repeat page loads
come from Cloudflare's nearest location instead of the origin.

Pages render in English or Simplified Chinese from the `lang` cookie or
`Accept-Language`, at the same URL, with `Vary: Accept-Language, Cookie`.
Cloudflare ignores that `Vary` for HTML, so two pieces keep a Chinese page
out of an English visitor's cache entry and the other way round:

- The site (`v2/src/site/cache-control.ts`): an English `GET` 200 HTML page
  is `public, max-age=0, s-maxage=300, stale-while-revalidate=60`. Chinese
  pages, any response that sets a cookie, `/lang`, 404, 429, every other
  non-200 status and non-`GET` methods are `private, no-store`. Other
  types (JSON from `/suggest`, `/healthz`) keep their route's own header.
- The zone: one Cache Rule makes HTML eligible for cache only on the
  beta, where no visitor could get Chinese. It skips `/api`, `/lang`,
  requests with a `lang` cookie and any `zh` in `Accept-Language`, uses the
  origin's Cache-Control for the edge TTL, and leaves browser TTL, cache key
  (query string included) and Vary handling at their defaults. Production's
  hosts are not matched. The rule's exact text is in the private ops repo.

The rule skips a request when `zh` appears anywhere in `Accept-Language`,
not only first, because the site picks Chinese when it is the best
supported language by quality, so `fr, zh` renders Chinese. Without the
rule Cloudflare does not cache HTML at all, whatever the header says.

There is no API token, so deploys do not purge the cache: a page can be up
to 6 minutes old after a deploy (5 minutes fresh, 1 stale while
refetching). That HTML names the previous build's `/_astro/` files, so each
image carries the previous image's `/_astro/` files forward for a week
(`v2/scripts/carry-assets.ts`, the `previous` stage in `v2/Dockerfile`,
ages in `dist/asset-ages.tsv`). CSS is inlined in every page, so only
scripts depend on this.

Check after a change, with a browser's headers (`curl -A 'Mozilla/5.0 ...
Chrome/131...' -H 'Accept: text/html'`): a course page's second fetch says
`cf-cache-status: HIT`; with `Accept-Language: zh-CN` or `Cookie:
lang=zh-CN` it is not a HIT and is in Chinese; 404 and 429 are not cached.

## Analytics in production

v2 sends page views and sampled web vitals to GA4 with Google's gtag.js
(docs/DECISIONS.md, "No Cloudflare Zaraz", #286), not Cloudflare Zaraz.

- **Settings.** Production's site-v2 sets `GA4_ID: G-B98Z7LLBL2`, the property v1 sends
  to; `ANALYTICS` defaults to `gtag` and `WEB_VITALS_SAMPLE` to 0.2, so
  neither needs setting. The beta sets production's `GA4_ID` too, so its
  visits count with madgrades.com's.
- **GA4.** In the production property, register `metric_rating` and
  `navigation_type` as event-scoped custom dimensions and `sample_rate` as
  an event-scoped custom metric (docs/PERFORMANCE.md).
- **No double counting at cut-over.** v1 and v2 pages both load gtag.js
  for `G-B98Z7LLBL2`, and each page comes from one of the two, so a view is
  counted once. Check on a v2 production page that DevTools, Network shows
  one `googletagmanager.com/gtag/js` request about 3 s after load and one
  `page_view` in `g/collect` (or GA4 DebugView with Google's Tag Assistant):
  one per page load, one for a page pressed (prerendered) and then clicked
  (turn DevTools off for the press, it disables prerendering), none for a
  page pressed but not clicked. Expect fewer GA4 views per day than v1 had:
  v1 counts each landing page view twice, v2 once. Note the cut-over date
  in GA4 as an annotation so the step is not read as lost traffic.
- **Zaraz.** Nothing loads Zaraz. The madgrades.com zone still has the
  test GA4 tool and its "Not staging host" trigger from the trial (#258);
  the owner can turn Zaraz off for the zone (zone, Zaraz, Settings)
  whenever convenient. Auto-inject is off, so leaving it on
  changes no page.

## Feature flags

New features ship turned off and the owner turns them on in their own
browser on the live site; any visitor can turn on what `/labs` lists, and
`MADGRADES_FLAGS_OFF` turns any of them off for everyone with a restart.
The owner's steps, the kill switch and how to ship a feature behind a
flag: [FEATURE-FLAGS.md](FEATURE-FLAGS.md).

## Seasonal snowfall

Winter snow (Dec 1 to end of Feb) is off by default: visitors see the
footer's "Snowfall" toggle unpressed and no canvas runs until they press
it. Spring petals and New Year confetti stay on by default. A visitor's
footer choice is kept in `localStorage` and always wins over the default.
`?season=winter` still previews snow.

To turn snow on by default (meant for the first real snowfall in
Madison), set `SNOWFALL_DEFAULT_ON: "true"` in the site-v2 server's
environment and restart site-v2. It is read at run time, so no rebuild
or new image is needed. Remove it (or set `"false"`) and restart to turn
the default off again.

## Crawlers

Checked 2026-12-08 (#249). What crawlers and AI assistants get. Changing
the zone's settings is the owner's call.

- The site serves `/robots.txt`, `/llms.txt`, `/sitemap.xml`, JSON-LD and
  markdown pages (docs/DECISIONS.md). The site's rate limit is the API's
  per-visitor limit for the site key: 60 pages at once, then a page a
  second, answered with 429 and `Retry-After`. robots.txt asks for
  `Crawl-delay: 1`, so a crawler that honors it is never refused; pages
  served from the edge cost no API calls at all.
- robots.txt disallows AI training crawlers (GPTBot, ClaudeBot, CCBot and
  others, docs/DECISIONS.md "No AI training") and says `ai-train=no`;
  search and answer crawlers stay allowed. Only search engines may crawl
  `/instructors/`, whose pages are `noindex` (docs/DECISIONS.md, "What
  search engines index").
- Cloudflare's bot and AI crawler settings for the zone allow search,
  answer and agent crawlers; they are documented in the private ops repo. Markdown
  for Agents (Cloudflare converting HTML on `Accept: text/markdown`) needs
  a paid plan, so the site does it itself.
- The HTML cache rule ("Edge cache" above) doesn't look at Accept,
  so a cached English page can answer `Accept: text/markdown` with HTML;
  the `.md` URLs always work. Making the rule skip requests that accept
  `text/markdown` would fix that (owner's call).

## Monitoring and alerts

UptimeRobot watches the site and the API; the footer shows its uptime
badge. Server errors are logged to stdout by Astro.

In a traffic spike each site worker turns pages past its limit away with a
503 and logs `Busy: turned away N pages` at most every 10 s
(docs/DECISIONS.md, "Past its limit, the server answers with a busy page").

## The v2 rollout on madgrades.com

madgrades.com moves from v1 (the classic variant) to v2 (the new variant)
step by step, at the same URLs (#633). Design: docs/DECISIONS.md, "The v2
rollout splits madgrades.com at Caddy".

**How it works.** Caddy on the production stack (Madgrades/dockerfiles)
serves madgrades.com. Each variant's own paths (`/_astro/`, `/og/`,
`/assets/` and the like) go straight to it; every other request asks the
`split` service, which answers with the variant, and Caddy proxies to
classic (v1's static build, from its existing host) or new (the site
service). Neither site knows about the rollout.

- A visitor's first page sets `mg_vid`, a random id kept a year. Their
  bucket is SHA-256(`v2_rollout:<salt>:<mg_vid>`) mod 10000; they get the
  new variant when the bucket is below `ROLLOUT_NEW_PERCENT` x 100. Raising
  the percent only moves classic visitors to new; lowering it only moves
  new ones back.
- `?variant=new` or `?variant=classic` on any URL sets `mg_variant`, which
  beats the bucket and the force switch, and reloads the URL without the
  parameter; `?variant=` clears it. The new variant's footer links "Use
  classic Madgrades" this way; classic shows "Try the new Madgrades" to
  visitors who chose classic.
- `ROLLOUT_FORCE: classic` sends everyone without an explicit choice to
  classic, whatever their bucket.
- Crawlers (search engines, link previews, AI crawlers) get classic until
  the percent is 100, so search engines see one variant. Both variants'
  canonical URLs are madgrades.com's.
- If the split service or the site doesn't answer, Caddy serves classic.
- Pages both variants serve answer `Vary: Cookie` and a private
  Cache-Control, so no shared cache hands one visitor's variant to another.
- Course, subject and instructor pages exist only in new, so Caddy keeps the
  site's own `public, s-maxage=300` on them (Madgrades/dockerfiles#410), and
  the Cloudflare Cache Rule "madgrades.com v2-only pages edge cache" caches
  them for up to 5 minutes. The rule skips the cache for the check cookie,
  the `lang`, `mg_range`, `mg_labs` and `mg_flags` cookies, Chinese or
  Spanish Accept-Language, `Accept: text/markdown`, and `?variant=` or
  `?staging=`; Caddy keeps the same requests, first visits that set the
  visitor cookie, and degraded pages private. Its Browser TTL is "Respect
  origin", so browsers still revalidate (`max-age=0`). Cached hits never
  reach Caddy, so the split log counts fewer of these pages, and a cached
  page outlives `ROLLOUT_FORCE=classic` by up to about 6 minutes. No other
  HTML on madgrades.com is cached.
- Every hit in GA4 carries `experiment: v2_rollout` and `variant`
  (`classic` or `new`), as params and user properties, and each variant
  sends one `experiment_exposure` per session (docs/ANALYTICS.md). Caddy
  logs each request with its variant, the reason, the visitor id and the
  upstream's time, on the host only, for up to 90 days.

**Changing the percent** is one value, `ROLLOUT_NEW_PERCENT` under `split`
in Madgrades/dockerfiles' `compose.production.yml`. Merging the change is
the deploy: the deployer rolls the split service within 5 minutes without
dropping a request (`docker compose restart deployer` on the host applies
it at once). From a checkout of Madgrades/dockerfiles, with `P` the new
percent:

```sh
P=10; git switch main && git pull --ff-only && git switch -c rollout-$P \
  && sed -i "s/ROLLOUT_NEW_PERCENT: \".*\"/ROLLOUT_NEW_PERCENT: \"$P\"/" compose.production.yml \
  && git commit -qam "Serve the new variant to $P% of madgrades.com" \
  && git push -u origin HEAD && gh pr create --fill \
  && gh pr merge --auto --squash --delete-branch
```

**Rolling back** is the same with `ROLLOUT_FORCE: "classic"` (everyone
without an explicit choice gets classic at once, and the percent stays
where it was for when the cause is fixed), or a lower `P`. Revert the
force switch to resume.

```sh
git switch main && git pull --ff-only && git switch -c rollout-force-classic \
  && sed -i 's/ROLLOUT_FORCE: ".*"/ROLLOUT_FORCE: "classic"/' compose.production.yml \
  && git commit -qam "Send every madgrades.com visitor to the classic variant" \
  && git push -u origin HEAD && gh pr create --fill \
  && gh pr merge --auto --squash --delete-branch
```

### Before the first step

- The URL parity check (below) passes at 100%, apart from its listed
  exceptions.
- The site runs on the production stack and the front door serves
  madgrades.com at 0%: `https://madgrades.com/?variant=new` shows the new
  variant (the response header `X-Madgrades-Variant: new`), and without the
  cookie every page is classic.
- The GA4 custom dimensions in docs/ANALYTICS.md are registered.
- AdSense is linked to the GA4 property: checked 2026-12-11 (Admin,
  Product links, Google AdSense links: the site's publisher ID, AdSense for
  Content, linked 2023), so GA4's publisher ad revenue splits by Variant.
- v1's beta invite (`BETA_INVITE_ENABLED`) is off, so classic visitors
  aren't sent to beta.madgrades.com while the rollout decides who sees
  the new variant.

### Schedule

The owner's plan; each step needs the owner's go and the previous step's
gates passing.

| Step | When | Percent |
| --- | --- | --- |
| Dark | now | 0: `?variant=new` only |
| 1 | 1 to 2 days during finals week | 1 |
| 2 | through winter break | 10 |
| 3 | around Jan 5 | 50 |
| 4 | around Jan 12, if the gates pass; otherwise hold at 50 until after add/drop | 100 |

- No percent changes from Jan 15 through the end of add/drop, except a
  rollback.
- At 100, crawlers get the new variant. Classic stays available through
  `?variant=classic` and the footer link until the end of February.

### Gates for each step

Treatment (visitors bucketed into new) against control (visitors bucketed
into classic), over the same days, so seasonality cancels out. Explicit
choices and crawlers are left out of both.

| Gate | Pass | Where to read it |
| --- | --- | --- |
| Sample ratio | no mismatch (p of 0.001 or more) | `scripts/rollout/report` on the host |
| 5xx rate | under 0.1% | `scripts/rollout/report` |
| 404 rate | no higher than control's | `scripts/rollout/report` |
| TTFB | p75 under 200 ms | `scripts/rollout/report` (upstream p75) plus Cloudflare's edge time; `npm run perf` from v2/ |
| LCP | p75 under 1.5 s | GA4 web vitals (the new variant sends them; docs/PERFORMANCE.md) |
| Engagement time per user | at least 95% of control | GA4, Engagement overview, compared by Variant |
| Search to course view | at least 95% of control | GA4 Explore funnel: `/search` view, then a `/courses/` view, by Variant |
| Ad revenue per 1,000 sessions | at least 90% of control | GA4, Monetization, Publisher ads, compared by Variant; ad slot views per session (`ad_slot_view`, both variants) as the cross-check. Since #1007 the new variant requests its ad only after a scroll or tap and classic at once, so visits that never scroll or tap the page outside links and controls lower only the new side |
| Opt-out rate | under 3% of the new variant's visitors | `scripts/rollout/report` (opt-outs) |

The report on the host, with the range of the step and its percent:

```sh
cd ~/madgrades && docker compose exec -T caddy sh -c 'cat /data/logs/split*.log' \
  | scripts/rollout/report --since 2026-12-14T00:00 --until 2026-12-16T00:00 --new-percent 1
```

### Rollback triggers

Force classic at once (above) on any of:

- 5xx over 1% for 5 minutes;
- any wrong data reported on the new variant;
- revenue per 1,000 sessions more than 15% below control over 3 days;
- opt-out rate over 5%.

Then find the cause, fix it on the beta, and resume at the step that
failed.

## URL parity check

Every URL v1 visitors and search engines know must answer on v2 with the
equivalent page before the v1-to-v2 ramp passes 0% (#633).
`v2/scripts/url-parity.ts` checks v1's routes and query strings and a seeded
sample of real course UUIDs (current and replaced), instructors and subjects
from a course-db release: each must be a 200 page, or one 301/302 to the
right course, search or directory page (course codes as course-db maps the
UUID, v1's parameters kept) that is then a 200. Read-only GETs, about three
a second, honouring 429 Retry-After; a run of about 580 URLs takes about
25 minutes. Never in CI.

```sh
gh release download -R Madgrades/madgrades-course-db -p course-db.sqlite.gz -D /tmp
gunzip /tmp/course-db.sqlite.gz
cd v2 && npm run url-parity -- --base https://beta.madgrades.com
```

`--course-db <file>` reads the database from elsewhere; `--seed <n>` picks
another sample. It prints pass counts per category, the pass rate and each
failure, and exits non-zero unless every URL passes. The ramp is gated on
100%, apart from the known exceptions and dropped parameters listed in the
script, each with its reason.
