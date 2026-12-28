# shellcheck shell=sh disable=SC2034,SC2154
# Adapts ../site-release/release.sh to the API, which keeps a database. A new
# version changes the database when it starts, and an older one may refuse it
# after that. So both are tried on a copy first (README.md).

API_HOST=${API_HOST:-api.madgrades.com} # the API refuses any other
LIVE_DATA=${LIVE_DATA:-/live-data}      # the API's data volume, read-only
TRIAL_DATA=${TRIAL_DATA:-/trial-data}   # the trial's own volume
API_USER=${API_USER:-65532}             # who the image runs as
TRIAL_COMPOSE=${TRIAL_COMPOSE:-/compose.trial.yml}
STAND_IN=${STAND_IN:-$CONTAINER-stand-in}
STAND_IN_COMPOSE=${STAND_IN_COMPOSE:-/compose.stand-in.yml}
# It starts in a few seconds, and an undo waits for it.
STAND_IN_SECONDS=${STAND_IN_SECONDS:-20}
TRIAL_ORIGIN=https://release-trial.invalid
# Kept free for the live site: a trial that needs more memory waits.
MIN_FREE_MB=${MIN_FREE_MB:-600}
# A path under /madgrades.v2. and the request, URL-encoded: reads that every
# version answers, each with a "name" from the course data. All methods take GET.
CHECK_CALLS='SubjectService/ListSubjects %7B%22pageSize%22%3A1%7D
CourseService/SearchCourses %7B%22query%22%3A%22calculus%22%7D
TermService/ListTerms %7B%22pageSize%22%3A1%7D'

fetch() { wget -q -T "${2:-10}" -O /dev/null --header "Host: $API_HOST" "$1" 2>/dev/null; }
# What the site's releases wait for. The API's own wait for nothing.
api_up() { :; }
# A site release is not judged while the API is down, so it could keep its turn
# from the API release that brings the API back. Down is what the site's service
# means by it: no answer in 2 seconds.
take_turn() { flock -n 9 || ! fetch "http://$CONTAINER:$SITE_PORT$HEALTH_PATH" 2; }

# Writes to the copied database by making a key, and reads with it.
check_candidate() {
  if ! key=$(docker exec "$CANDIDATE" madgrades-api site-key create --origin "$TRIAL_ORIGIN" 2>/dev/null); then
    log "the trial container could not write to the copied database"
    return 1
  fi
  echo "$CHECK_CALLS" | while read -r method message; do
    wget -q -T 10 -O - --header "Host: $API_HOST" --header "Origin: $TRIAL_ORIGIN" \
      --header "Authorization: Bearer $key" \
      "http://$CANDIDATE:$SITE_PORT/madgrades.v2.$method?encoding=json&message=$message" 2>/dev/null |
      grep -q '"name"' || { log "the trial container failed on $method"; exit 1; }
  done
}

empty_trial_data() { find "$TRIAL_DATA" -mindepth 1 -delete; }

# Fills the trial's volume with the newest backup, which the API makes each day
# and each time it starts, so its tables are the live ones.
copy_data() {
  backup=$(find "$LIVE_DATA/backups" -name 'api-[0-9]*.sqlite' 2>/dev/null | sort | tail -n 1)
  if [ -z "$backup" ]; then
    log "NOT RELEASED $NAME: there is no backup of its database to try it on"
    return 1
  fi
  empty_trial_data && mkdir "$TRIAL_DATA/course-db" &&
    cp "$backup" "$TRIAL_DATA/api.sqlite" && chown -R "$API_USER:$API_USER" "$TRIAL_DATA"
}

# Tries the image on the copy, then the last good image on what it leaves, so
# an image that goes live can always be undone.
try_candidate() {
  free=$(awk '/^MemAvailable:/ { print int($2 / 1024) }' /proc/meminfo)
  if [ "$free" -lt "$MIN_FREE_MB" ]; then
    log "$NAME $(short "$1") waits: $free MB of memory is free, and a trial needs $MIN_FREE_MB"
    return 2
  fi
  copy_data || return 2
  export COMPOSE_FILE="compose.yml:$TRIAL_COMPOSE"
  try_image "$1"
  tried=$?
  if [ "$tried" = 0 ] && good=$(image_id "$GOOD_TAG") && ! is_bad "$good" && [ "$good" != "$1" ]; then
    try_image "$good"
    tried=$?
    if [ "$tried" = 1 ]; then
      log "the last good $NAME can't run on the database this one leaves, so it could not be undone"
      # The live one may be the step before this one, once it is proven.
      [ -z "$(cat "$WATCHING" 2>/dev/null)" ] || tried=2
    fi
  fi
  unset COMPOSE_FILE
  empty_trial_data
  return "$tried"
}

# Starts the last good image beside the API, on the live database and under the
# same names on the network, so something answers while the API's container is
# replaced. The last good image, because it is the one known to run on the
# database both before and after the swap. Without it the swap still goes on:
# the site tries again for a few seconds, and an undo must not wait long.
before_swap() {
  [ "$(docker inspect -f '{{.State.Health.Status}} {{.Image}}' "$STAND_IN" 2>/dev/null)" = "healthy $(image_id "$GOOD_TAG")" ] && return
  docker rm -f "$STAND_IN" >/dev/null 2>&1
  if ! output=$(export "$IMAGE_VAR=$GOOD_TAG" COMPOSE_FILE="compose.yml:$STAND_IN_COMPOSE" &&
    compose run -d --no-deps --use-aliases --name "$STAND_IN" "$SERVICE"); then
    log "no stand-in for the $NAME during the swap: $output"
    docker rm -f "$STAND_IN" >/dev/null 2>&1
  elif ! (START_SECONDS=$STAND_IN_SECONDS && wait_healthy "$STAND_IN"); then
    log "no stand-in for the $NAME during the swap: it did not become healthy"
    docker rm -f "$STAND_IN" >/dev/null 2>&1
  fi
}

# Stops the stand-in once the API itself answers, or now, letting its calls
# finish.
after_swap() {
  docker inspect "$STAND_IN" >/dev/null 2>&1 || return 0
  [ "${1:-}" = now ] || [ "$(docker inspect -f '{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null)" = healthy ] || return 0
  docker stop "$STAND_IN" >/dev/null 2>&1
  docker rm -f "$STAND_IN" >/dev/null 2>&1
}
