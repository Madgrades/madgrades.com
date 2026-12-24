# Site releases

`release.sh` puts each new site-v2 image on madgrades.com and undoes a bad
one by itself. It runs as a small container beside the site.

Every minute it looks for a new `site-v2:latest`. For a new one it:

1. Starts it beside the live site, where no visitor reaches it, and loads a
   few pages. An image that fails this twice is given up on, and the live
   site is left alone.
2. Swaps it in.
3. Watches it for 10 minutes. It puts the last good image back when the site
   fails its health check 3 times in a row, keeps restarting, or when over 2%
   of requests, and at least 10, fail with a 5xx across at least 3 checks. If
   that many failed in the minutes before the release too, the errors aren't
   blamed on it and only its health counts.

An image that was given up on or undone is never released again, so a
rollback cannot loop: ship a fix or a revert, which is a new image. A newer
image does not wait for the 10 minutes to end unless it failed a first try, and the last good image stays
the last one that passed a full watch. While the API is down nothing is
released or judged, because every version of the site fails then.

The image tag `madgrades-site:live` says what the site should run. The script
moves the tag before it touches a container, so if it is stopped at any point
it finishes the job when it starts again. That also means it starts the site
again if someone stops it: stop `site-release` first.

The API has its own release service, [`../api-release`](../api-release/README.md),
which runs the same script. The two take turns, so a new site waits while an API
release is being watched.

## Using it

- What happened: `docker logs site-release`. A line with `ROLLED BACK`,
  `NOT RELEASED`, `ROLLBACK FAILED` or `THE SITE IS DOWN` needs someone to
  look.
- Pause releases: `docker stop site-release`. The site keeps running.
- Try a failed image again: delete its lines from `/state/bad` and
  `/state/attempts` in the container.
- Test a change to the script: `sh release.test.sh` (needs Docker, takes
  under a minute).

## Setting it up

The site's compose service must run the image
`${SITE_IMAGE:-madgrades-site:live}` with `pull_policy: never`, and any other
image updater must skip it. Then, with
`APP_DIR` (that compose file's directory) and `METRICS_URL` (Caddy's metrics,
with `per_host` on) in `.env`, run `docker compose up -d` here.

On a new server, first give the site something to run:

```sh
docker pull ghcr.io/madgrades/site-v2:latest
docker tag ghcr.io/madgrades/site-v2:latest madgrades-site:live
```
