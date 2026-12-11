# Deploying madgrades.com

## Environments

- Local: api-v2 in Docker (`ghcr.io/madgrades/api-v2`) serving a course
  data release on port 18090, and `npm run dev` in `v2/` on port 4321. The
  site key for `http://localhost:4321` lives only in the gitignored
  `v2/.env` (template: `v2/.env.example`).
- Production today: v1, built by `.github/workflows/prod.yml` and published
  to Surge, behind Cloudflare at madgrades.com. `build-and-publish.yml`
  also publishes a v1 image to GHCR.
- Production for v2: not deployed yet. The plan is the `v2/Dockerfile`
  image (Astro's Node server, distroless, non-root, port 8080) beside
  api-v2, behind Cloudflare, which caches pages per their Cache-Control.
  Where it runs is an owner decision (needs an issue before the first
  deploy).

- Staging for v2: staging.madgrades.com, on the staging host
  dev.keenant.com (OVH, Virginia), shared with the owner's other apps. The
  site image runs beside its own api-v2 (own `api.sqlite`, own site key for
  `https://staging.madgrades.com`, course data from course-db's releases),
  behind the host's Caddy and Cloudflare (Flexible SSL, proxied A record).
  Madgrades/dockerfiles `staging/` defines it and its README covers
  installing and operating it. Search engines are asked not to index it.
- Public beta for v2: `beta.madgrades.com`, a dedicated public preview host
  separate from internal `staging.madgrades.com` (see "Public beta").

## Public beta (`beta.madgrades.com`)

Before cutting over `madgrades.com` to v2, `beta.madgrades.com` serves a
separately pinned v2 release for public testing while `staging.madgrades.com`
remains reserved for internal staging deploys.

1. **Cloudflare DNS:** Add a proxied `A` record for `beta.madgrades.com`
   pointing to the host running the v2 beta container (matching the zone's
   Flexible SSL mode).
2. **Docker Compose (`Madgrades/dockerfiles`):** Run a dedicated `beta`
   service (for example `madgrades-beta-site` on the `web` network) pinned
   via its own digest variable (`BETA_SITE_V2_IMAGE`) so deploying a new
   staging image does not disrupt public beta visitors. Pass:
   - `SITE_ORIGIN: https://beta.madgrades.com`
   - `SITE_KEY`: an `api-v2` site key created with
     `madgrades-api site-key create --origin https://beta.madgrades.com`
   - `API_URL`, `TRUSTED_PROXY: "true"`, and analytics/AdSense IDs matching
     the desired beta configuration.
   Once wired, updating public beta is a single-line digest pin.
3. **Caddy:** Add an `http://beta.madgrades.com` block mirroring
   `staging/Caddyfile` (Cloudflare IP allowlist, `header X-Robots-Tag
   "noindex, nofollow"`, `X-Forwarded-For` from `CF-Connecting-IP`, and
   `lb_try_duration 5s`), reversing to `madgrades-beta-site:8080`:

   ```caddyfile
   http://beta.madgrades.com {
     @cloudflare remote_ip <cloudflare-cidrs>
     @local remote_ip 127.0.0.0/8 ::1
     header X-Robots-Tag "noindex, nofollow"
     handle @cloudflare {
       reverse_proxy madgrades-beta-site:8080 {
         header_up X-Forwarded-For {http.request.header.CF-Connecting-IP}
         lb_try_duration 5s
         lb_try_interval 100ms
       }
     }
     handle @local {
       reverse_proxy madgrades-beta-site:8080 {
         lb_try_duration 5s
         lb_try_interval 100ms
       }
     }
     handle {
       respond 403
     }
   }
   ```

4. **Application behavior:** When the server's `SITE_ORIGIN` is
   `https://beta.madgrades.com` (or with `?beta=1` on a server whose
   `SITE_ORIGIN` is localhost or 127.0.0.1, or a dev build), v2
   server-renders `BetaBanner` with zero JS and
   zero CLS, linking back to the same path on `https://madgrades.com` and
   `mailto:hello@madgrades.com`, and emits `<meta name="robots" content="noindex" />`.
   `madgrades.com` and `staging.madgrades.com` render no beta chrome. On v1,
   `BetaPreviewSeam` invites visitors to preview the equivalent path on
   `https://beta.madgrades.com` and can be dismissed via `localStorage`. It
   is off until `BETA_INVITE_ENABLED` in `v1/src/config/betaInvite.js` is set
   to `true`; merging that one-line change to `main` redeploys v1.

## Resources

| Resource | What | Managed by |
| --- | --- | --- |
| Surge project | v1's static hosting | `prod.yml` and `staging.yml` |
| GHCR `madgrades/madgrades.com` | v1 image | `build-and-publish.yml` |
| Cloudflare zone madgrades.com | DNS, TLS, page cache | the owner, by hand |
| Staging host dev.keenant.com | v2 staging stack, `madgrades-staging` Compose project | Madgrades/dockerfiles `staging/` |

## Secrets

v1's secrets live in GitHub Actions secrets. Staging v2's live in
`staging/.env` on the staging host (mode 600); production v2's will live in
the secret store the production host uses. Never commit them, paste them into
chats or logs, or keep the only copy in a file.

| Secret | Becomes | Read by |
| --- | --- | --- |
| `SITE_KEY` | api-v2 site key bound to the site's origin | v2 server (environment) |
| `UPTIME_ROBOT_API_KEY` | read-only monitor key for the footer badge | v2 server (optional) |
| `ENV_FILE`, `SURGE_LOGIN`, `SURGE_TOKEN` | v1 build settings and Surge deploy | `prod.yml`, `staging.yml` |
| `PUBLISHING_GITHUB_USERNAME`, `PUBLISHING_GITHUB_TOKEN` | GHCR push | `build-and-publish.yml` |

The v2 server reads all settings at run time (Astro `astro:env` with secret
access), so one image runs in any environment. A local site key is made
with `madgrades-api site-key create --origin http://localhost:4321` against
a local api-v2 and written straight into `v2/.env`, never printed.

### Agent identities

Agents have no production credentials. They build and test locally and
open PRs; only the coordinator deploys.

## Deploying

Only the coordinator deploys, in batches.

- v1: merging a change under `v1/` to main runs `prod.yml`.
- v2: the `v2` workflow publishes `ghcr.io/madgrades/site-v2` from main.
  Pinning its digest in Madgrades/dockerfiles `docker-compose.yml` deploys
  it: the staging host's timer pulls that repo every five minutes and runs
  the image with `API_URL`, `SITE_KEY`, `SITE_ORIGIN`,
  `TRUSTED_PROXY=true` (behind Cloudflare) and the optional keys. Staging's
  api-v2 runs the api-v2 digest pinned there too.
- Deploys don't drop requests: Madgrades/dockerfiles `deploy/rollout.sh`
  starts the new container, waits for the image's healthcheck (`/healthz`,
  200 when the server is up and api-v2 answers), then stops the old one,
  which finishes its requests in flight on SIGTERM (docs/DECISIONS.md).
- Deploy the API before site code that depends on it.
- After a deploy: check main's latest completed CI run, run the e2e suite
  with `BASE_URL` set to the live site, verify reported fixes there.

## Rolling back

v1: revert the merge on main; `prod.yml` redeploys. v2: run the previous
image tag.

## Database backups

The site stores no data. Course data releases belong to the API
(`Madgrades/api-data` publishes them).

## Versions

The v2 server reports its commit in the footer's revision badge
(`PUBLIC_GIT_REV`, set at build). Fingerprinted assets under `/_astro/` are
immutable for a year. HTML is revalidated by browsers every time and, for
English pages on staging, kept by Cloudflare for five minutes (see "Edge
cache").

## Edge cache

Approved by the owner for staging.madgrades.com only (2026-12-08, #240).
Repeat page loads come from Cloudflare's nearest location instead of the
origin in Virginia.

Pages render in English or Simplified Chinese from the `lang` cookie or
`Accept-Language`, at the same URL, with `Vary: Accept-Language, Cookie`.
Cloudflare ignores that `Vary` for HTML, so two pieces keep a Chinese page
out of an English visitor's cache entry and the other way round:

- The site (`v2/src/site/cache-control.ts`): an English `GET` 200 HTML page
  is `public, max-age=0, s-maxage=300, stale-while-revalidate=60`. Chinese
  pages, any response that sets a cookie, `/lang`, 404, 429, every other
  non-200 status and non-`GET` methods are `private, no-store`. Other
  types (JSON from `/suggest`, `/healthz`) keep their route's own header.
- The zone: one Cache Rule, "staging HTML edge cache", that makes HTML
  eligible for cache only where no visitor could get Chinese:

  ```
  (http.host eq "staging.madgrades.com"
    and not starts_with(http.request.uri.path, "/api")
    and not starts_with(http.request.uri.path, "/lang")
    and not http.cookie contains "lang="
    and not any(lower(http.request.accepted_languages[*])[*] contains "zh"))
  ```

  Action: eligible for cache; edge TTL "use cache-control header if
  present, bypass cache if not"; browser TTL, cache key (query string
  included) and Vary handling left at their defaults. Production's
  hosts are not matched.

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

- **Compose.** Production's site-v2 service (`site` in Madgrades/dockerfiles
  `docker-compose.yml`) sets `GA4_ID: G-B98Z7LLBL2`, the property v1 sends
  to; `ANALYTICS` defaults to `gtag` and `WEB_VITALS_SAMPLE` to 0.2, so
  neither needs setting. Staging sets `ANALYTICS: gtag` and the "Madgrades
  staging (test)" property, `GA4_ID: G-NYF11M3ZPW`, so staging visits never
  reach production's property.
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
  staging GA4 tool and its "Not staging host" trigger from the trial
  (#258); the owner can turn Zaraz off for the zone (zone, Zaraz,
  Settings) whenever convenient. Auto-inject is off, so leaving it on
  changes no page.

## Crawlers

Checked 2026-12-08 (#249). What crawlers and AI assistants get, and the
zone settings that decide it. The zone's settings were only read; changing
them is the owner's call.

- The site serves `/robots.txt`, `/llms.txt`, `/sitemap.xml`, JSON-LD and
  markdown pages (docs/DECISIONS.md). The site's rate limit is the API's
  per-visitor limit for the site key: 60 pages at once, then a page a
  second, answered with 429 and `Retry-After`. robots.txt asks for
  `Crawl-delay: 1`, so a crawler that honors it is never refused; pages
  served from the edge cost no API calls at all.
- robots.txt disallows AI training crawlers (GPTBot, ClaudeBot, CCBot and
  others, docs/DECISIONS.md "No AI training") and says `ai-train=no`;
  search and answer crawlers stay allowed.
- Zone madgrades.com, Free plan, as found:
  - AI Crawl Control: Search, Training and Agents policies all "Allow (do
    not block)", every personal agent allowed, no crawler blocked. Bot
    Preference Sync (which prepends robots.txt rules) off. AI Labyrinth
    off.
  - Bot Fight Mode off. Browser Integrity Check on: it blocks requests
    with missing or forged browser headers, but curl, wget and the AI
    crawlers' user agents all got 200 on staging.
  - Security level is the automatic "always protected" setting. No custom
    WAF rules, no rate limiting rules; IP access rules are 16 allow rules.
  - Markdown for Agents (Cloudflare converting HTML on `Accept:
    text/markdown`) needs the Pro plan, so the site does it itself.
  - Cloudflare adds a comment-only content-signals preamble to robots.txt
    (no rules), before the site's own.
- The staging HTML cache rule ("Edge cache" above) doesn't look at Accept,
  so a cached English page can answer `Accept: text/markdown` with HTML;
  the `.md` URLs always work. Adding `and not any(lower(http.request.headers["accept"][*])[*] contains "text/markdown")`
  to the rule would fix that (owner's call).

## Monitoring and alerts

UptimeRobot watches the site and the API; the footer shows its uptime
badge. Server errors are logged to stdout by Astro.
