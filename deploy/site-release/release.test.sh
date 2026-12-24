#!/bin/sh
# Runs release.sh against throwaway sites in local Docker: `sh release.test.sh`.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
group=${1:-}
if [ -z "$group" ]; then
  docker pull -q docker:29-cli >/dev/null
  docker pull -q busybox >/dev/null
  pids=''
  for group in trial errors unhealthy outage interrupted restarted compose swap stuck held long-outage; do
    sh "$0" "$group" &
    pids="$pids $!"
  done
  result=0
  for pid in $pids; do wait "$pid" || result=1; done
  [ "$result" = 0 ] && echo "all passed" || echo "FAILED"
  exit "$result"
fi

tmp=$(mktemp -d)
id=srt$$
cleanup() {
  docker rm -f $id-web $id-half $id-web-candidate $id-peer $id-run >/dev/null 2>&1 || true
  docker network rm $id >/dev/null 2>&1 || true
  for tag in v1 v2 dead broken sick latest live good next; do
    docker rmi "$id:$tag" "$id-keep:$tag" >/dev/null 2>&1 || true
  done
  docker run --rm -v "$tmp:/t" busybox sh -c 'rm -rf /t/*' >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
mkdir -p "$tmp/app" "$tmp/state" "$tmp/peer" "$tmp/bin"

# A stand-in site: static files. A second tag keeps the script from deleting it.
build() { # version, setup, command
  printf 'FROM busybox\nRUN mkdir -p /w && echo %s >/w/index.html && %s\nHEALTHCHECK --interval=1s --retries=2 CMD wget -q -O /dev/null http://127.0.0.1:8080/index.html\nCMD ["sh","-c","%s"]\n' \
    "$1" "$2" "$3" | docker build -q -t "$id:$1" -t "$id-keep:$1" - >/dev/null
}
serve='exec httpd -f -p 8080 -h /w'
build v1 'touch /w/healthz /w/page' "$serve"
build v2 'touch /w/healthz /w/page' "$serve"

cat >"$tmp/app/compose.yml" <<YML
name: $id
services:
  web:
    image: \${SITE_IMAGE:-$id:live}
    pull_policy: never
    container_name: $id-web
    init: true
    stop_grace_period: 1s
    networks: { default: { aliases: [$id-web] } }
networks: { default: { name: $id, external: true } }
YML
# Images here are local, so there is nothing to pull.
# With a file named after a compose command in the state directory, that fails.
cat >"$tmp/bin/docker" <<'SH'
#!/bin/sh
[ "$1" = pull ] && exit 0
if [ "$1" = compose ] && [ -f "/state/fail-$2" ]; then
  # Once per run of an `up`, so putting the old image back can work.
  [ "$2" = up ] && rm /state/fail-up
  echo "no space left on device"
  exit 1
fi
exec /usr/local/bin/docker "$@"
SH
chmod +x "$tmp/bin/docker"

metrics() { # requests, of them 5xx
  printf 'caddy_http_request_duration_seconds_count{code="200",host="madgrades.com"} %s\ncaddy_http_request_duration_seconds_count{code="500",host="madgrades.com"} %s\n' \
    "$1" "$2" >"$tmp/peer/metrics.new"
  mv "$tmp/peer/metrics.new" "$tmp/peer/metrics"
}
docker network create $id >/dev/null
metrics 1.0e+06 50
touch "$tmp/peer/api"
docker run -d --init --name $id-peer --network $id -v "$tmp/peer:/w:ro" busybox httpd -f -p 80 -h /w >/dev/null
docker tag $id:v1 $id:live
docker tag $id:v1 $id:latest
site_up() { (cd "$tmp/app" && docker compose up -d >/dev/null 2>&1); }
site_up

start() { # docker run flags
  docker run "$@" --name $id-run --network $id -e ONCE="${once-1}" \
    -e PATH=/fake:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    -e APP_DIR="$tmp/app" -e CONTAINER=$id-web \
    -e REMOTE_IMAGE=$id:latest -e LIVE_TAG=$id:live -e GOOD_TAG=$id:good -e NEXT_TAG=$id:next \
    -e API_CHECK=http://$id-peer/api -e METRICS_URL=http://$id-peer/metrics \
    -e CHECK_PATHS=/page -e PAGE_RETRY_SECONDS=1 -e POLL_SECONDS=1 \
    -e START_SECONDS=20 -e WATCH_SECONDS="${watch:-3}" -e WATCH_STEP=1 \
    -e HOLD_SECONDS="${hold:-1}" \
    -v /var/run/docker.sock:/var/run/docker.sock -v "$tmp/bin:/fake:ro" \
    -v "$here/release.sh:/release.sh:ro" -v "$tmp/app:$tmp/app:ro" -v "$tmp/state:/state" \
    --init docker:29-cli sh /release.sh 2>&1
}
run() { start --rm; }
# Runs a command once the release being tested is live.
once_live() {
  (
    for _ in $(seq 80); do
      if docker logs $id-run 2>&1 | grep -q "is live;"; then break; fi
      sleep 0.3
    done
    sleep 1.5
    eval "$1"
  ) &
}
fail() { echo "FAIL $1"; echo "$out"; exit 1; }
expect() { # name, live version, log text
  live=$(docker exec $id-web cat /w/index.html 2>&1) || true
  if [ "$live" != "$2" ] || ! echo "$out" | grep -q "$3"; then
    fail "$1: live is $live, wanted $2 and '$3'"
  fi
  if echo "$out" | grep -q "ROLL" && ! echo "$3" | grep -q "ROLL"; then
    fail "$1: rolled back"
  fi
  echo "ok   $1"
}
ship() { docker tag "$id:$1" $id:latest; }

case $group in
trial)
  build dead true 'exit 1'
  build broken 'touch /w/healthz' "$serve"
  out=$(run); expect "leaves an unchanged site alone" v1 started
  ship dead
  out=$(run); expect "tries a failed image again" v1 "trying again"
  out=$(run); expect "gives up on an image that does not start" v1 "NOT RELEASED"
  ship broken
  out=$(run; docker rm -f $id-run >/dev/null 2>&1; run); expect "gives up on an image with a broken page" v1 "NOT RELEASED"
  out=$(run)
  if echo "$out" | grep -q "trying site"; then fail "tried a bad image again"; fi
  expect "never tries a bad image again" v1 started
  ;;
errors)
  ship v2
  # shellcheck disable=SC2016
  once_live 'for n in 1 2 3 4 5; do metrics 100${n}000 $((50 + n * 900)); sleep 1.2; done'
  out=$(watch=20 run); expect "undoes a release that raises errors" v1 "ROLLING BACK.*requests failed"
  ;;
unhealthy)
  # Passes its trial, then stops being healthy to the watch.
  build sick 'touch /w/healthz /w/page' "$serve"
  ship sick
  once_live "docker exec $id-web rm /w/healthz"
  out=$(watch=20 run); expect "undoes a release that stops being healthy" v1 "ROLLING BACK.*not healthy"
  ship v2
  out=$(run); expect "releases the next good image" v2 "is good"
  ;;
outage)
  ship v2
  # Errors go on after the last failed API check, as in a real recovery.
  # shellcheck disable=SC2016
  once_live 'rm "$tmp/peer/api"; metrics 1000100 90; sleep 3; metrics 1000200 180; touch "$tmp/peer/api"'
  out=$(watch=6 run); expect "keeps a release through an API outage" v2 "is good"
  ship v1
  once_live 'metrics 1000300 280'
  out=$(watch=6 run); expect "keeps a release through one burst of errors" v1 "is good"
  rm "$tmp/peer/api"
  ship v2
  out=$(run); expect "holds a release while the API is down" v1 "waits"
  ;;
interrupted)
  out=$(run); expect "marks the first image good" v1 started
  docker rm -f $id-web >/dev/null
  out=$(run); expect "brings back a missing site" v1 "starting it"
  docker rm -f $id-web >/dev/null
  (cd "$tmp/app" && docker compose create >/dev/null 2>&1)
  out=$(run); expect "starts a site that was created but not started" v1 "starting it"
  # What a killed swap leaves: the old site, and its replacement half made.
  docker create --name $id-half --network $id --label com.docker.compose.project=$id \
    --label com.docker.compose.service=web --label com.docker.compose.oneoff=False \
    --label com.docker.compose.container-number=1 $id:v2 >/dev/null
  ship v2
  out=$(run); expect "ships past a half-made container" v2 "is good"
  if docker inspect $id-half >/dev/null 2>&1; then fail "left the half-made container"; fi
  # Stopped after noting the bad image, before putting the good one back.
  docker tag $id:v1 $id:live
  site_up
  docker image inspect -f '{{.Id}}' $id:v1 | docker run --rm -i -v "$tmp/state:/s" busybox sh -c 'cat >>/s/bad'
  out=$(run); expect "finishes an interrupted rollback" v2 "ROLLED BACK: live again"
  ;;
restarted)
  # Stopped mid-watch: it leaves promptly, and the next start watches again.
  build sick 'touch /w/healthz /w/page' "$serve"
  ship sick
  once='' watch=60 start -d >/dev/null
  # shellcheck disable=SC2016
  once_live 'docker stop -t 30 $id-run >/dev/null'
  wait
  out=$(docker logs $id-run 2>&1); docker rm -f $id-run >/dev/null
  expect "stops cleanly during a watch" sick "stopped"
  docker exec $id-web rm /w/healthz
  out=$(watch=20 run); expect "goes on watching after a restart" v1 "ROLLING BACK.*not healthy"
  ;;
compose)
  ship v2
  cp "$tmp/app/compose.yml" "$tmp/good.yml"
  echo 'nonsense: [' >>"$tmp/app/compose.yml"
  out=$(run); expect "does not blame the image for a broken compose file" v1 "could not start a trial"
  cp "$tmp/good.yml" "$tmp/app/compose.yml"
  out=$(run); expect "releases it once the file is fixed" v2 "is good"
  ;;
swap)
  out=$(run); expect "marks the first image good" v1 started
  ship v2
  for _ in 1 2 3; do
    docker run --rm -v "$tmp/state:/s" busybox touch /s/fail-up
    out=$(run); expect "keeps the old site when the swap fails" v1 "could not be swapped in"
  done
  if echo "$out" | grep -q "is good"; then fail "called a failed swap good"; fi
  if [ "$(docker image inspect -f '{{.Id}}' $id:good)" != "$(docker image inspect -f '{{.Id}}' $id:v1)" ]; then
    fail "moved the good tag on a failed swap"
  fi
  out=$(run); expect "releases it once Docker works again" v2 "is good"
  # The site's compose file forgets SITE_IMAGE.
  sed -i "s/image: .*/image: $id:live/" "$tmp/app/compose.yml"
  ship v1
  out=$(run); expect "does not trust a trial of the wrong image" v2 "ran another image"
  ;;
stuck)
  # The live image is bad and is also the last good one.
  out=$(run); expect "marks the first image good" v1 started
  docker image inspect -f '{{.Id}}' $id:v1 | docker run --rm -i -v "$tmp/state:/s" busybox sh -c 'cat >>/s/bad'
  ship v2
  out=$(run); expect "ships a fix when there is nothing to go back to" v2 "is good"
  # The same with no good image at all.
  docker image inspect -f '{{.Id}}' $id:v2 | docker run --rm -i -v "$tmp/state:/s" busybox sh -c 'cat >/s/bad'
  docker rmi $id:good >/dev/null
  ship v1
  out=$(run); expect "ships a fix when no image is known good" v1 "is good"
  ;;
held)
  # A newer image that can't be tried must not stop the watch on the live one.
  build sick 'touch /w/healthz /w/page' "$serve"
  ship sick
  # shellcheck disable=SC2016
  once_live 'docker exec $id-web rm /w/healthz; docker run --rm -v "$tmp/state:/s" busybox touch /s/fail-run; ship v2'
  once='' watch=30 hold=60 start -d >/dev/null
  for _ in $(seq 60); do
    if docker logs $id-run 2>&1 | grep -q "ROLLED BACK"; then break; fi
    sleep 0.5
  done
  out=$(docker logs $id-run 2>&1); docker rm -f $id-run >/dev/null
  expect "goes on watching while a newer image waits" v1 "ROLLING BACK.*not healthy"
  ;;
long-outage)
  build sick 'touch /w/healthz /w/page' "$serve"
  ship sick
  # shellcheck disable=SC2016
  once_live 'rm "$tmp/peer/api"; docker exec $id-web rm /w/healthz; sleep 9; touch "$tmp/peer/api"'
  out=$(watch=6 run); expect "judges a release only after an API outage ends" v1 "ROLLING BACK.*not healthy"
  ;;
esac
