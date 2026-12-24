#!/bin/sh
# Runs release.sh with api.sh against throwaway APIs in local Docker:
# `sh release.test.sh`.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
group=${1:-}
if [ -z "$group" ]; then
  docker pull -q docker:29-cli >/dev/null
  docker pull -q busybox >/dev/null
  pids=''
  for group in safe one-way two-steps trial crash held low-memory errors turns no-gap; do
    sh "$0" "$group" &
    pids="$pids $!"
  done
  result=0
  for pid in $pids; do wait "$pid" || result=1; done
  [ "$result" = 0 ] && echo "all passed" || echo "FAILED"
  exit "$result"
fi

tmp=$(mktemp -d)
id=art$$
cleanup() {
  docker rm -f $id-api $id-api-candidate $id-api-stand-in $id-client $id-peer $id-run $id-turn >/dev/null 2>&1 || true
  docker network rm $id >/dev/null 2>&1 || true
  docker volume rm $id-data $id-trial $id-turns >/dev/null 2>&1 || true
  for tag in v1 v2 slow-1 slow-2 safe one-way remove broken unreadable latest live good next; do
    docker rmi "$id:$tag" "$id-keep:$tag" >/dev/null 2>&1 || true
  done
  docker run --rm -v "$tmp:/t" busybox sh -c 'rm -rf /t/*' >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
mkdir -p "$tmp/app" "$tmp/state" "$tmp/peer" "$tmp/bin" "$tmp/image"

# A stand-in API. Its database is a file with the newest migration applied and
# the oldest server that can still use it (0 for one that doesn't say), then a
# line for each write. As the API does, it migrates and backs up as it starts.
cat >"$tmp/image/start" <<'SH'
#!/bin/sh
db=/data/api.sqlite
[ -f $db ] || echo "0 0" >$db
read -r applied oldest <$db
if [ "$applied" -gt "$KNOWS" ]; then
  if [ "$oldest" = 0 ] || [ "$oldest" -gt "$KNOWS" ]; then echo "a newer database"; exit 1; fi
elif [ "$applied" -lt "$KNOWS" ]; then
  [ -z "$BAD_MIGRATION" ] || { echo "the migration failed"; exit 1; }
  sed -i "1s/.*/$KNOWS $OLDEST/" $db
fi
mkdir -p /data/backups
cp $db "/data/backups/api-$(date +%s).sqlite"
[ -f /data/course-db/release.sqlite ] || { echo "no course data"; exit 1; }
[ ! -f /w/slow ] || sleep 4
exec httpd -f -p 8080 -h /w
SH
cat >"$tmp/image/madgrades-api" <<'SH'
#!/bin/sh
echo key >>/data/api.sqlite && echo mg_key
SH
chmod +x "$tmp/image/start" "$tmp/image/madgrades-api"
build() { # tag, newest migration, oldest server, setup, bad migration
  cat >"$tmp/image/Dockerfile" <<DOCKER
FROM busybox
COPY start madgrades-api /bin/
RUN mkdir -p /data /w/docs /w/madgrades.v2.SubjectService /w/madgrades.v2.CourseService /w/madgrades.v2.TermService \
  && echo $1 >/w/index.html && touch /w/healthz /w/docs/index.html \
  && echo '{"name":"x"}' >/w/madgrades.v2.SubjectService/ListSubjects \
  && echo '{"name":"x"}' >/w/madgrades.v2.CourseService/SearchCourses \
  && echo '{"name":"x"}' >/w/madgrades.v2.TermService/ListTerms \
  && ${4:-true} && chown -R 65532 /data /w
ENV KNOWS=$2 OLDEST=$3 BAD_MIGRATION=${5:-}
USER 65532
HEALTHCHECK --interval=1s --start-period=10s --start-interval=1s --retries=2 CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz
CMD ["start"]
DOCKER
  docker build -q -t "$id:$1" -t "$id-keep:$1" "$tmp/image" >/dev/null
}
build v1 4 0

cat >"$tmp/app/compose.yml" <<YML
name: $id
services:
  api:
    image: \${API_IMAGE:-$id:live}
    pull_policy: never
    container_name: $id-api
    restart: unless-stopped
    init: true
    stop_grace_period: 1s
    volumes: ["api-data:/data"]
    networks: { default: { aliases: [$id-api] } }
networks: { default: { name: $id, external: true } }
volumes: { api-data: { name: $id-data, external: true } }
YML
sed "s/api-release-trial-data/$id-trial/" "$here/compose.trial.yml" >"$tmp/trial.yml"
# Images here are local, so there is nothing to pull.
cat >"$tmp/bin/docker" <<'SH'
#!/bin/sh
[ "$1" = pull ] && exit 0
exec /usr/local/bin/docker "$@"
SH
chmod +x "$tmp/bin/docker"

metrics() { # requests, of them 5xx
  printf 'caddy_http_request_duration_seconds_count{code="200",host="madgrades.com"} %s\ncaddy_http_request_duration_seconds_count{code="502",host="api.madgrades.com"} %s\n' \
    "$1" "$2" >"$tmp/peer/metrics.new"
  mv "$tmp/peer/metrics.new" "$tmp/peer/metrics"
}
docker network create $id >/dev/null
for volume in data trial turns; do docker volume create $id-$volume >/dev/null; done
docker run --rm -v $id-data:/data $id:v1 sh -c 'mkdir /data/course-db && touch /data/course-db/release.sqlite'
metrics 1000 0
docker run -d --init --name $id-peer --network $id -v "$tmp/peer:/w:ro" busybox httpd -f -p 80 -h /w >/dev/null
docker tag $id:v1 $id:live
docker tag $id:v1 $id:latest
(cd "$tmp/app" && docker compose up -d >/dev/null 2>&1)
for _ in $(seq 40); do
  if docker exec $id-api wget -q -O /dev/null http://127.0.0.1:8080/healthz 2>/dev/null; then break; fi
  sleep 0.3
done

run() { start --rm; }
# Runs until its log has a text, or for a minute.
run_until() {
  once='' start -d >/dev/null
  for _ in $(seq 120); do
    if docker logs $id-run 2>&1 | grep -q "$1"; then break; fi
    sleep 0.5
  done
  docker logs $id-run 2>&1
  docker rm -f $id-run >/dev/null
}
start() { # docker run flags
  docker run "$@" --name $id-run --network $id -e ONCE="${once-1}" \
    -e PATH=/fake:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    -e NAME=api -e SERVICE_FILE=/api.sh -e IMAGE_VAR=API_IMAGE -e SERVICE=api \
    -e APP_DIR="$tmp/app" -e CONTAINER=$id-api -e LOCK_FILE=/turn/lock \
    -e REMOTE_IMAGE=$id:latest -e LIVE_TAG=$id:live -e GOOD_TAG=$id:good -e NEXT_TAG=$id:next \
    -e METRICS_URL=http://$id-peer/metrics -e SITE_HOST="madgrades.com api.madgrades.com" \
    -e CHECK_PATHS="/ /docs/" -e PAGE_RETRY_SECONDS=1 -e POLL_SECONDS=1 -e MIN_FREE_MB="${min_free:-0}" \
    -e START_SECONDS=20 -e STAND_IN_SECONDS="${stand_in_seconds:-20}" -e WATCH_SECONDS="${watch:-3}" -e WATCH_STEP=1 -e HOLD_SECONDS="${hold:-1}" -e BASELINE_SECONDS=2 \
    -v /var/run/docker.sock:/var/run/docker.sock -v "$tmp/bin:/fake:ro" \
    -v "$here/../site-release/release.sh:/release.sh:ro" -v "$here/api.sh:/api.sh:ro" \
    -v "$tmp/trial.yml:/compose.trial.yml:ro" -v "${stand_in:-$here/compose.stand-in.yml}:/compose.stand-in.yml:ro" -v "$tmp/app:$tmp/app:ro" -v "$tmp/state:/state" \
    -v $id-data:/live-data:ro -v $id-trial:/trial-data -v $id-turns:/turn \
    --init docker:29-cli sh /release.sh 2>&1
}
# Runs a command once the release being tested is live.
once_live() {
  (
    for _ in $(seq 200); do
      if docker logs $id-run 2>&1 | grep -q "is live;"; then break; fi
      sleep 0.3
    done
    sleep 1.5
    eval "$1"
  ) &
}
database() { docker run --rm -v $id-data:/data busybox cat /data/api.sqlite | tr '\n' ' '; }
fail() { echo "FAIL $1"; echo "$out"; exit 1; }
expect() { # name, live version, database, log text
  live=$(docker exec $id-api cat /w/index.html 2>&1) || true
  data=$(database)
  if [ "$live" != "$2" ] || [ "$data" != "$3" ] || ! echo "$out" | grep -q "$4"; then
    fail "$1: live is $live with $data, wanted $2 with $3 and '$4'"
  fi
  if docker run --rm -v $id-trial:/t busybox ls -A /t | grep -q .; then fail "$1: left a copy of the database"; fi
  if docker inspect $id-api-stand-in >/dev/null 2>&1; then fail "$1: left the stand-in running"; fi
  echo "ok   $1"
}
# Asks for a page over and over, as the site does: again for about 3 seconds
# when the API doesn't answer. Writes a line for each page that still failed.
steady_traffic() {
  docker run -d --init --name $id-client --network $id busybox sh -c '
    while :; do
      n=0
      until wget -q -T 5 -O /dev/null "http://$0:8080/" 2>/dev/null; do
        n=$((n + 1)); [ "$n" -lt 15 ] || { echo failed; break; }
        sleep 0.2
      done
      echo asked
      sleep 0.05
    done' $id-api >/dev/null
}
no_failed_pages() { # name
  asked=$(docker logs $id-client 2>&1 | grep -c asked)
  if docker logs $id-client 2>&1 | grep -q failed || [ "$asked" -lt 50 ]; then
    fail "$1: $(docker logs $id-client 2>&1 | grep -c failed) of $asked pages failed"
  fi
  echo "ok   $1 ($asked pages)"
}
ship() { docker tag "$id:$1" $id:latest; }

case $group in
safe)
  build v2 4 0
  build safe 5 4
  ship v2
  out=$(run); expect "releases a version with the same database" v2 "4 0 " "is good"
  ship safe
  once_live "docker exec $id-api sh -c 'echo user >>/data/api.sqlite; rm /w/healthz'"
  out=$(watch=20 run); expect "undoes a version that changed the database, and keeps its data" v2 "5 4 user " "ROLLED BACK"
  ;;
one-way)
  build one-way 5 5
  ship one-way
  out=$(run); expect "tries a version it could not undo again" v1 "4 0 " "could not be undone"
  out=$(run); expect "gives up on a version it could not undo" v1 "4 0 " "NOT RELEASED"
  # The database doesn't say which servers can use it.
  build one-way 6 0
  ship one-way
  out=$(run); expect "does not trust a database that says nothing" v1 "4 0 " "could not be undone"
  ;;
two-steps)
  # The second step arrives while the first is still being watched.
  build v2 5 4
  build remove 6 5
  ship v2
  once_live "docker tag $id:remove $id:latest"
  out=$(watch=12 hold=3 run_until "is good.*" )
  if echo "$out" | grep -q "NOT RELEASED"; then fail "refused the second step for good"; fi
  expect "waits to prove the first of two steps" v2 "5 4 " "could not be undone"
  out=$(run); expect "then releases the second" remove "6 5 " "is good"
  ;;
trial)
  build broken 5 4 true yes
  ship broken
  out=$(run); expect "keeps a failed migration off the live database" v1 "4 0 " "it failed its checks"
  build unreadable 5 4 'rm /w/madgrades.v2.CourseService/SearchCourses'
  ship unreadable
  out=$(run); expect "keeps a version that fails a call off the live database" v1 "4 0 " "failed on CourseService/SearchCourses"
  ;;
crash)
  build v2 4 0
  ship v2
  # Up again at each check, so only the restarts show.
  once_live "for n in 1 2 3; do docker exec $id-api kill 1; sleep 1.5; done"
  out=$(watch=30 run); expect "undoes a version that keeps crashing" v1 "4 0 " "ROLLED BACK"
  ;;
low-memory)
  # A release that can't be tried must not start the live one's watch over.
  build v2 4 0
  build safe 5 4
  ship v2
  once_live "docker tag $id:safe $id:latest; docker exec $id-run touch /tmp/low"
  cat >"$tmp/bin/awk" <<'SH'
#!/bin/sh
if [ -f /tmp/low ] && [ "$2" = /proc/meminfo ]; then echo 1; else exec /usr/bin/awk "$@"; fi
SH
  chmod +x "$tmp/bin/awk"
  out=$(watch=10 hold=2 min_free=50 run_until "is good"); expect "proves the live version while a newer one waits for memory" v2 "4 0 " "is good"
  if ! echo "$out" | grep -q "of memory is free"; then fail "the newer version did not wait"; fi
  ;;
errors)
  build v2 4 0
  build safe 5 4
  ship v2
  # shellcheck disable=SC2016
  once_live 'for n in 1 2 3 4 5; do metrics $((1000 + n * 100)) $((n * 20)); sleep 1.2; done'
  out=$(watch=20 run); expect "undoes a version that raises errors" v1 "4 0 " "ROLLING BACK.*requests failed"
  # The same errors, from before the release.
  (for n in $(seq 40); do metrics $((2000 + n * 100)) $((100 + n * 20)); sleep 0.7; done) &
  errors=$!
  once='' watch=8 start -d >/dev/null
  sleep 5
  ship safe
  for _ in $(seq 80); do
    if docker logs $id-run 2>&1 | grep -qE "is good|ROLL"; then break; fi
    sleep 0.5
  done
  out=$(docker logs $id-run 2>&1); docker rm -f $id-run >/dev/null; kill "$errors" 2>/dev/null || true
  expect "does not blame a version for errors that were there before it" safe "5 4 " "failing before.*"
  ;;
held)
  build v2 4 0
  ship v2
  out=$(min_free=9999999 run); expect "waits for memory" v1 "4 0 " "of memory is free"
  docker run --rm -v $id-data:/data busybox rm -r /data/backups
  out=$(run); expect "does not release without a copy to try it on" v1 "4 0 " "NOT RELEASED api: there is no backup"
  ;;
no-gap)
  # Each needs 4 seconds before it answers, longer than the site tries again.
  build slow-1 4 0 'touch /w/slow'
  build slow-2 5 4 'touch /w/slow'
  ship slow-1
  steady_traffic
  out=$(run); expect "releases a slow version" slow-1 "4 0 " "is good"
  no_failed_pages "answers throughout a release"
  ship slow-2
  once_live "docker exec $id-api rm /w/healthz"
  out=$(watch=20 run); expect "undoes a slow version" slow-1 "5 4 " "ROLLED BACK"
  no_failed_pages "answers throughout an undo"
  # Nothing can stand in, which must not hold up an undo.
  echo 'services: { api: { volumes: [missing-volume:/x] } }' >"$tmp/broken.yml"
  build safe 5 4
  ship safe
  once_live "docker exec $id-api rm /w/healthz"
  out=$(stand_in=$tmp/broken.yml watch=20 run)
  expect "undoes a version without a stand-in" slow-1 "5 4 " "no stand-in for the api"
  # One that hangs must not hold it up for long either.
  echo 'services: { api: { healthcheck: { test: ["CMD", "false"], start_period: 15m } } }' >"$tmp/hangs.yml"
  build one-way 5 4 'touch /w/hangs'
  ship one-way
  once_live "docker exec $id-api rm /w/healthz"
  out=$(stand_in=$tmp/hangs.yml stand_in_seconds=4 watch=20 run)
  expect "undoes a version when the stand-in hangs" slow-1 "5 4 " "ROLLED BACK"
  started=$(date -d "$(echo "$out" | sed -n 's/ ROLLING BACK.*//p')" +%s)
  ended=$(date -d "$(echo "$out" | sed -n 's/ ROLLED BACK.*//p')" +%s)
  [ $((ended - started)) -lt 20 ] || fail "waited $((ended - started)) seconds for a stand-in that hangs"
  # Left by a swap that was cut short, it would answer for the new version.
  build v2 5 4 'touch /w/other'
  ship v2
  once_live "docker run -d --name $id-api-stand-in busybox sleep 600 >/dev/null"
  out=$(watch=12 run); expect "watches a version without the stand-in" v2 "5 4 " "is good"
  ;;
turns)
  build v2 4 0
  ship v2
  docker run -d --init --name $id-turn -v $id-turns:/turn busybox flock /turn/lock sleep 600 >/dev/null
  out=$(run); expect "waits for the site's release" v1 "4 0 " "waits for another"
  docker exec $id-api rm /w/healthz
  out=$(run); expect "does not wait while the live API is down" v2 "4 0 " "is good"
  docker rm -f $id-turn >/dev/null
  ship v1
  out=$(run); expect "takes its turn once it is free" v1 "4 0 " "is good"
  ;;
esac
