# Deploying madgrades.com

## Environments

- Local: api-v2 in Docker (`ghcr.io/madgrades/api-v2`) serving a course
  data release on port 18090, and `npm run dev` in `v2/` on port 4321. The
  site key for `http://localhost:4321` lives only in the gitignored
  `v2/.env` (template: `v2/.env.example`).
- Production: madgrades.com serves v2 to everyone (#957): the
  `v2/Dockerfile` image (Astro's Node server, distroless, non-root, port
  8080) beside api-v2, released by `deploy/site-release/` ("Deploying"
  below).
- Classic: v1 stays at https://classic.madgrades.com for visitors who prefer
  it ("Classic Madgrades" below), until #537 removes it.

There is no beta or staging site: a new build runs first on the hermetic
stack in CI, then as the release service's trial beside the live site.

Hosting runbooks (servers, proxies, DNS and TLS settings, where secrets
are kept) live in a private ops repo.

## Resources

| Resource | What | Managed by |
| --- | --- | --- |
| Surge project | v1's static hosting | `prod.yml` |
| GHCR `madgrades/madgrades.com` | v1 image | `build-and-publish.yml` |
| GHCR `madgrades/site-v2` | v2 image | the `v2` workflow |
| Cloudflare zone madgrades.com | DNS, TLS, page cache | the owner, by hand |
| `site-release` container | puts each new site-v2 image live and undoes a bad one | `deploy/site-release/` |
| `api-release` container | the same for each new api-v2 image | `deploy/api-release/` |

## Configuration

Every variable site-v2 and api-v2 read, by class (#670). Values never go
in this repo, a chat or a log; this lists names only.

- **Required:** the service refuses to start without it and names it.
- **Feature:** optional in dev and tests, required where `MADGRADES_ENV`
  is `production`: site-v2 exits at startup naming each missing
  one (`v2/src/site/readiness/features.ts`). Without one, a page quietly
  degrades, such as the uptime badge reading Unknown.
- **Optional:** has a default or is off on purpose.

"Stack" below means the value comes from the Compose file that runs the
service on the production host; ".env" means the host's `.env`. The Compose
file must set `MADGRADES_ENV: production`, so a missing feature stops a
release instead of degrading a page.

### site-v2

| Variable | Class | Where it lives |
| --- | --- | --- |
| `MADGRADES_ENV` | Optional (`dev`; `production` on the live site) | stack |
| `API_URL` | Required | stack |
| `SITE_KEY` | Required | .env |
| `SITE_ORIGIN` | Required | stack |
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
| `MADGRADES_CHECK_KEY` | Optional: our checks' own rate-limit bucket | .env |
| `MADGRADES_GITHUB_TOKEN` | Optional: a higher GitHub rate limit for data checks | .env |
| `MADGRADES_ADDR` and the other retired variables | Refused: setting one stops the server | none |
| `MADGRADES_BUDGET_DB` | Tests only | none |

### Checks around a deploy

- Startup: a production site-v2 missing a feature exits, so the release
  service's trial of it fails and the live site is left alone.
- Before the swap and for 10 minutes after it, the release service checks
  the new image and undoes a bad one (`deploy/site-release/README.md`).
- `/readyz` reports each feature as configured, off, missing or degraded,
  and answers 503 unless ready. The release service doesn't read it, since
  it also fails when an outside service is slow.

## Secrets

v1's secrets live in GitHub Actions secrets. v2's are kept outside this
repo (see the private ops repo). Never commit them, paste them into chats
or logs, or keep the only copy in a file.

| Secret | Becomes | Read by |
| --- | --- | --- |
| `SITE_KEY` | api-v2 site key bound to the site's origin | v2 server (environment) |
| `UPTIME_ROBOT_API_KEY` | read-only monitor key for the footer badge | v2 server (feature: required in production) |
| `MADGRADES_FLAG_KEY` | signs the owner's feature-flag cookie and `/flags` links (docs/FEATURE-FLAGS.md); made on the host with `openssl rand -base64 48` straight into `.env` | v2 server (feature: required in production) |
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
Send the check cookie (`madgrades_check`, docs/TESTING.md), as every check
of the live site does.

Fingerprinted assets under `/_astro/` are immutable for a year. The site asks
browsers to revalidate HTML every time and lets Cloudflare keep English
pages for an hour (see "Edge cache").

## Edge cache

Course, subject and instructor pages on madgrades.com are cached at
Cloudflare (#952), so repeat loads come from its nearest location instead of
the origin.

Pages render in English, Spanish or Simplified Chinese from the `lang` cookie or
`Accept-Language`, at the same URL, with `Vary: Accept-Language, Cookie`.
Cloudflare ignores that `Vary` for HTML, so two pieces keep a translated page
out of an English visitor's cache entry and the other way round:

- The site (`v2/src/site/cache-control.ts`): an English `GET` 200 HTML page
  is `public, max-age=0, s-maxage=3600, stale-while-revalidate=3600`
  (#967). Translated pages, a saved timeframe, any response that sets a cookie, `/lang`, 404,
  429, every other non-200 status and methods other than `GET` and `HEAD` are `private,
  no-store`. Other types (JSON from `/suggest`, `/healthz`) keep their route's own header.
- The zone: the Cache Rule "madgrades.com v2-only pages edge cache" makes
  those pages' HTML eligible. It skips the check cookie, the `lang`,
  `mg_range`, `mg_labs` and `mg_flags` cookies, Chinese or Spanish
  `Accept-Language`, `Accept: text/markdown`, and `?variant=` or
  `?staging=`. The origin's Cache-Control sets the edge and browser TTLs.
  The rule's exact text is in the private ops repo.

The rule skips a request when `zh` appears anywhere in `Accept-Language`,
not only first, because the site picks Chinese when it is the best
supported language by quality, so `fr, zh` renders Chinese. Without the
rule Cloudflare does not cache HTML at all, whatever the header says.

There is no API token, so deploys do not purge the cache: a page can be up
to 2 hours old after a deploy or a rollback (1 hour fresh, 1 stale while
refetching). That HTML names the previous build's `/_astro/` files, so each
image carries the previous image's `/_astro/` files forward for a week
(`v2/scripts/carry-assets.ts`, the `previous` stage in `v2/Dockerfile`,
ages in `dist/asset-ages.tsv`). Scripts and the shared
stylesheet (#970) depend on this.

Check after a change, with a browser's headers (`curl -A 'Mozilla/5.0 ...
Chrome/131...' -H 'Accept: text/html'`): a course page's second fetch says
`cf-cache-status: HIT`; with `Accept-Language: zh-CN` or `Cookie:
lang=zh-CN` it is not a HIT and is in Chinese; 404 and 429 are not cached.

## Analytics in production

v2 sends page views and sampled web vitals to GA4 with Google's gtag.js
(docs/DECISIONS.md, "No Cloudflare Zaraz", #286), not Cloudflare Zaraz.

- **Settings.** Production's site-v2 sets `GA4_ID: G-B98Z7LLBL2`, the property v1 sends
  to; `ANALYTICS` defaults to `gtag` and `WEB_VITALS_SAMPLE` to 0.2, so
  neither needs setting.
- **GA4.** In the production property, register `metric_rating` and
  `navigation_type` as event-scoped custom dimensions and `sample_rate` as
  an event-scoped custom metric (docs/PERFORMANCE.md).
- **No double counting.** v1 and v2 pages both load gtag.js for
  `G-B98Z7LLBL2`, and each page comes from one of the two, so a view is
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
`MADGRADES_FLAGS_OFF` turns any of them off for everyone once the container is recreated.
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
environment and recreate its container. It is read at run time, so no rebuild
or new image is needed. Remove it (or set `"false"`) and recreate it to turn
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
  answer and agent crawlers; they are documented in the private ops repo.
  Keep Cloudflare's "Training" bot setting on allow: it also blocks
  crawlers that do both search and training, so it answered Googlebot and
  Bingbot 403 while it was on (2026-12-21 to 2026-12-23). The custom rule
  "Block AI training crawlers" blocks AI crawlers without touching search
  engines.
- Markdown for Agents (Cloudflare converting HTML on `Accept: text/markdown`) needs
  a paid plan, so the site does it itself.
- The HTML cache rule ("Edge cache" above) skips requests that accept
  `text/markdown`, so they always reach the site; the `.md` URLs work too.

## Monitoring and alerts

UptimeRobot watches the site and the API; the footer shows its uptime
badge. Server errors are logged to stdout by Astro.

In a traffic spike each site worker turns pages past its limit away with a
503 and logs `Busy: turned away N pages` at most every 10 s
(docs/DECISIONS.md, "Past its limit, the server answers with a busy page").

## Classic Madgrades

The gradual move from v1 to v2 ended in December 2026 with v2 at 100%
(#633, #957, where the results are). There is no percentage to change any
more. To undo a bad change, see "Rolling back" above.

- v2's "Use classic Madgrades" links go to the matching page on
  classic.madgrades.com, or its home page when v1 has no such page
  (`v2/src/site/beta-preview.ts`, #963).
- `?variant=classic` on madgrades.com goes to the same page there, and
  `?variant=new` comes back.
- v1's "Try the new Madgrades" links use `?variant=new`
  (`v1/src/utils/rolloutChoice.js`). The invite under its header shows while
  `BETA_INVITE_ENABLED` in `v1/src/config/betaInvite.js` is `true`.
- GA4 hits still carry `experiment: v2_rollout` and `variant`
  (docs/ANALYTICS.md).

## URL parity check

Every URL v1 visitors and search engines know must answer on v2 with the
equivalent page (#633).
`v2/scripts/url-parity.ts` checks v1's routes and query strings and a seeded
sample of real course UUIDs (current and replaced), instructors and subjects
from a course-db release: each must be a 200 page, or one 301/302 to the
right course, search or directory page (course codes as course-db maps the
UUID, v1's parameters kept) that is then a 200. Read-only GETs, about three
a second, honouring 429 Retry-After; a run of about 580 URLs takes about
25 minutes. Never in CI. Run it from a network no one else is using
(docs/TESTING.md, "Checks against the live site").

```sh
gh release download -R Madgrades/madgrades-course-db -p course-db.sqlite.gz -D /tmp
gunzip /tmp/course-db.sqlite.gz
cd v2 && npm run url-parity -- --base https://madgrades.com
```

`--course-db <file>` reads the database from elsewhere; `--seed <n>` picks
another sample. It prints pass counts per category, the pass rate and each
failure, and exits non-zero unless every URL passes. It allows for the known exceptions and dropped parameters listed in the
script, each with its reason.
