# API releases

Releases each new api-v2 image and undoes a bad one by itself, with
[`../site-release/release.sh`](../site-release/README.md). `api.sh` holds what
is different for the API.

An API release can't be undone by only starting the old image again. The new
one changes the database when it starts, and the old one may refuse to run
after that. Putting an old copy of the database back would lose the accounts
and tokens made since. So a release goes live only once going back is known to
work, and the live database is never replaced:

1. The new image starts on a copy of the database, beside the live API, where
   no visitor reaches it. The course data is mounted read-only. It has to
   write to the copy and answer a few calls.
2. The last good image starts on the copy the new one has changed, and has to
   do the same. If it can't, the release is refused.
3. The new image is swapped in and watched for 10 minutes. The last good one
   comes back, on the database as it is, when the API fails its health check 3
   times in a row, keeps restarting, or when over 2% of the requests to the
   site and the API fail with a 5xx.

Something answers throughout. Before each swap, and before the last good image
comes back, a stand-in (`api-stand-in`) starts from the last good image on the
live database, under the same names on the network. It stops once the API's own
container is healthy. When the stand-in doesn't become healthy within 20
seconds, the swap goes on without it and the log says `no stand-in`. Then the
API is gone until the container is replaced, and pages can fail.

The old image runs on the changed database only when the migration says it can
(`PRAGMA user_version`, api.madgrades.com's `v2/CONTRIBUTING.md`).

The site and the API take turns: while one has a release that could still be
undone, the other's waits, so a failure is blamed on the right one. An API
release doesn't wait while the live API is down.

What this can't undo is damage to the data itself, such as a migration that
empties a column. The API backs the database up before it migrates it, as
`before-migration-<number>.sqlite` with its other backups, and restoring that
is a decision for a person.

## Using it

- What happened: `docker logs api-release`, with the same words as the site's.
- Refused with `could not be undone`: split the change in two releases. The
  first stops using what the second removes. The second can merge at once: it
  waits until the first has passed its watch.
- Try a refused image again: delete its lines from `/state/bad` and
  `/state/attempts` in the container.
- A trial waits while less than 600 MB of memory is free (`MIN_FREE_MB`).
- Release something by hand that can't be undone: stop `api-release`, tag the
  image both `madgrades-api:live` and `madgrades-api:good`, run
  `docker compose up -d api` where the API's compose file is, and start
  `api-release` again.
- Test a change: `sh release.test.sh` and `sh ../site-release/release.test.sh`
  (they need Docker and take a few minutes).

## Setting it up

Needs Docker Engine 26 or later. The API's compose service must run the image
`${API_IMAGE:-madgrades-api:live}` with `pull_policy: never`, name its data
volume `api-data`, keep backups in `/data/backups`, and be skipped by any other
image updater. Start `../site-release` first, since it makes the volume they
take turns with. Then, with `APP_DIR` and `METRICS_URL` as for the site and
`API_DATA_VOLUME` (the data volume's full name) in `.env`:

```sh
docker tag "$(docker inspect -f '{{.Image}}' api)" madgrades-api:live
docker compose up -d
```
