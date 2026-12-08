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

No staging until there are many users. Then it gets its own cloud project.

## Resources

| Resource | What | Managed by |
| --- | --- | --- |
| Surge project | v1's static hosting | `prod.yml` and `staging.yml` |
| GHCR `madgrades/madgrades.com` | v1 image | `build-and-publish.yml` |
| Cloudflare zone madgrades.com | DNS, TLS, page cache | the owner, by hand |

## Secrets

All secrets live in GitHub Actions secrets today; v2's will live in the
secret store the production host uses. Never commit them, paste them into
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
- v2: `docker build --build-arg PUBLIC_GIT_REV=$(git rev-parse --short HEAD) v2`,
  then run the image with `API_URL`, `SITE_KEY`, `SITE_ORIGIN`,
  `TRUSTED_PROXY=true` (behind Cloudflare) and the optional keys. Not wired
  to a workflow yet.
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
immutable for a year; HTML is cached for five minutes in browsers and a day
at the edge, refreshed in the background for a week.

Pages render in English or Simplified Chinese from the `lang` cookie or
`Accept-Language`, at the same URL, with `Vary: Accept-Language, Cookie`.
Cloudflare ignores that `Vary` for HTML, so Chinese pages are sent as
`private` and never stored at the edge. Before v2 serves visitors, add a
Cloudflare cache rule that bypasses the edge cache when the `lang` cookie
is `zh-CN` or `Accept-Language` starts with `zh`; without it a Chinese
browser can get an English page cached at the edge.

## Monitoring and alerts

UptimeRobot watches the site and the API; the footer shows its uptime
badge. Server errors are logged to stdout by Astro.
