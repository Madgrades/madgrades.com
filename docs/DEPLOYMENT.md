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
immutable for a year; HTML is cached for five minutes in the visitor's
browser only (`private, max-age=300`) and never at the edge.

Pages render in English or Simplified Chinese from the `lang` cookie or
`Accept-Language`, at the same URL, with `Vary: Accept-Language, Cookie`.
Cloudflare ignores that `Vary` for HTML, so every HTML page, in every
language, is sent as `private` and Cloudflare never stores it (it reports
`cf-cache-status: DYNAMIC`). No cache rule is needed, and one added later
still cannot store a `private` page unless it overrides the origin's
Cache-Control (#206, #207).

## Monitoring and alerts

UptimeRobot watches the site and the API; the footer shows its uptime
badge. Server errors are logged to stdout by Astro.
