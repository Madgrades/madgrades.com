#!/bin/sh
# Ships new images of a service and undoes a bad one (README.md). It is written
# for the site; SERVICE_FILE names a script that adapts it to another service.
#
# LIVE_TAG is the image the service should run, and each step moves that tag
# before touching a container. So whatever interrupts this script, the next
# pass compares the service with the tag and finishes the job.
set -u

NAME=${NAME:-site}
SERVICE_FILE=${SERVICE_FILE:-}
REMOTE_IMAGE=${REMOTE_IMAGE:-ghcr.io/madgrades/site-v2:latest}
LIVE_TAG=${LIVE_TAG:-madgrades-site:live}
GOOD_TAG=${GOOD_TAG:-madgrades-site:good}
NEXT_TAG=${NEXT_TAG:-madgrades-site:next}
IMAGE_VAR=${IMAGE_VAR:-SITE_IMAGE} # what the compose file reads the image from
APP_DIR=${APP_DIR:?the directory of the compose file that defines the service}
SERVICE=${SERVICE:-web}
CONTAINER=${CONTAINER:-$SERVICE}
CANDIDATE=${CANDIDATE:-$CONTAINER-candidate}
SITE_PORT=${SITE_PORT:-8080}
[ -n "$SERVICE_FILE" ] || : "${API_CHECK:?a URL that answers 200 when the API is up}"
METRICS_URL=${METRICS_URL:?Caddy metrics URL}
SITE_HOST=${SITE_HOST:-madgrades.com} # or several, separated by spaces
# Not /readyz, which also fails when an outside service is slow.
HEALTH_PATH=${HEALTH_PATH:-/healthz}
CHECK_PATHS=${CHECK_PATHS:-/ /search?query=calculus /subjects}
STATE_DIR=${STATE_DIR:-/state}
POLL_SECONDS=${POLL_SECONDS:-60}
START_SECONDS=${START_SECONDS:-150}
WATCH_SECONDS=${WATCH_SECONDS:-600}
WATCH_STEP=${WATCH_STEP:-15}
PAGE_RETRY_SECONDS=${PAGE_RETRY_SECONDS:-5}
MAX_ATTEMPTS=${MAX_ATTEMPTS:-2}
HOLD_SECONDS=${HOLD_SECONDS:-300}
MAX_FAILED_CHECKS=${MAX_FAILED_CHECKS:-3}
MIN_BAD_STEPS=${MIN_BAD_STEPS:-3}
MIN_ERRORS=${MIN_ERRORS:-10}
MAX_ERROR_PERCENT=${MAX_ERROR_PERCENT:-2}
MAX_RESTARTS=${MAX_RESTARTS:-3}
BASELINE_SECONDS=${BASELINE_SECONDS:-300}
LOCK_FILE=${LOCK_FILE:-} # shared by services that must take turns

BAD="$STATE_DIR/bad"           # images never to release again
ATTEMPTS="$STATE_DIR/attempts" # an image ID a line for each failed try
WATCHING="$STATE_DIR/watching" # the live image, until it passes its watch
SHIPPED="$STATE_DIR/shipped"   # images to delete once nothing needs them

# A stop waits for the running docker command, so it never cuts a swap short.
stopping=''
trap 'stopping=1' TERM INT
rest() {
  [ -n "$stopping" ] && return
  sleep "$1" &
  wait $!
}

log() { echo "$(date -u +%FT%TZ) $*"; }
short() { echo "$1" | cut -c8-19; }
image_id() { docker image inspect -f '{{.Id}}' "$1" 2>/dev/null; }
# The image the site is running, or nothing when it isn't running.
running_id() {
  docker inspect -f '{{if .State.Running}}{{.Image}}{{end}}' "$CONTAINER" 2>/dev/null
}
fetch() { wget -q -T "${2:-10}" -O /dev/null "$1" 2>/dev/null; }
# As patient as the site's own health check: an API too slow for that check is
# down as far as judging the site goes.
api_up() { fetch "$API_CHECK" 2; }
is_bad() { grep -qxF "$1" "$BAD"; }
# Whether there is another image to go back to.
can_go_back() {
  good=$(image_id "$GOOD_TAG") && ! is_bad "$good" && [ "$good" != "$(image_id "$LIVE_TAG")" ]
}
# Leaves an image alone for a while, so one that can't be released now doesn't
# keep interrupting the watch on the live one.
hold() { held=$1 held_until=$(($(date +%s) + HOLD_SECONDS)); }
held='' held_until=0
# Whether Docker keeps restarting a container, because it keeps exiting.
keeps_restarting() {
  [ "$(docker inspect -f '{{.RestartCount}}' "$1" 2>/dev/null || echo 0)" -ge "$MAX_RESTARTS" ]
}
# Held from a trial to the end of the watch, so only one service at a time has
# a release that could be undone. Docker or a crash ending this script ends it.
take_turn() { [ -z "$LOCK_FILE" ] || flock -n 9; }
end_turn() { [ -z "$LOCK_FILE" ] || flock -u 9; }
compose() { (cd "$APP_DIR" && docker compose "$@" 2>&1); }

wait_healthy() {
  left=$START_SECONDS
  while [ "$left" -gt 0 ]; do
    case $(docker inspect -f '{{.State.Status}} {{.State.Health.Status}}' "$1" 2>/dev/null) in
      "running healthy") return 0 ;;
      exited* | dead* | *unhealthy) return 1 ;;
    esac
    keeps_restarting "$1" && return 1
    sleep 2
    left=$((left - 2))
  done
  return 1
}

# Makes the service run LIVE_TAG, whatever state its containers are in.
apply_live() {
  want=$(image_id "$LIVE_TAG") || { log "no image is tagged $LIVE_TAG"; return 1; }
  project=$(compose config | sed -n 's/^name: *//p')
  # An interrupted swap leaves a half-made container under another name, which
  # makes the next swap remove the running site without starting a new one.
  docker ps -a --filter "label=com.docker.compose.project=$project" \
    --filter "label=com.docker.compose.service=$SERVICE" \
    --filter label=com.docker.compose.oneoff=False --format '{{.Names}}' |
    while read -r name; do
      [ "$name" = "$CONTAINER" ] || docker rm -f "$name" >/dev/null 2>&1
    done
  if ! output=$(compose up -d --no-deps "$SERVICE"); then
    log "docker compose failed: $output"
    return 1
  fi
  [ "$(running_id)" = "$want" ]
}

# What a service does to keep answering while its container is replaced, in its
# SERVICE_FILE. after_swap also runs on every pass, to finish a cut short one,
# and as "after_swap now" in a watch, which must judge the live image alone.
before_swap() { :; }
after_swap() { :; }

# Puts the last good image back, when can_go_back. Safe to repeat until it works.
restore_good() {
  before_swap
  good=$(image_id "$GOOD_TAG") && docker tag "$GOOD_TAG" "$LIVE_TAG" && apply_live &&
    { wait_healthy "$CONTAINER" || ! api_up; } && [ "$(running_id)" = "$good" ] || {
    log "ROLLBACK FAILED: the $NAME is not healthy on the last good image"
    return 1
  }
  rm -f "$WATCHING"
  after_swap
  log "ROLLED BACK: live again on $(short "$good")"
}

roll_back() {
  log "ROLLING BACK $NAME $(short "$1"): $2"
  echo "$1" >>"$BAD"
  forget_counts # its errors aren't the next one's baseline
  if can_go_back; then
    restore_good
  else
    rm -f "$WATCHING"
    log "ROLLBACK FAILED: there is no other good image; the next new one is released"
  fi
}

# A failure can be passing, so an image is given up on only after a few tries.
failed_try() {
  echo "$1" >>"$ATTEMPTS"
  if [ "$(grep -cxF "$1" "$ATTEMPTS")" -ge "$MAX_ATTEMPTS" ]; then
    echo "$1" >>"$BAD"
    log "NOT RELEASED $NAME $(short "$1"): $2; the live $NAME is unchanged"
  else
    log "$NAME $(short "$1"): $2; trying again later"
    hold "$1"
  fi
}

page_ok() {
  for _ in 1 2 3; do
    fetch "$1" && return
    sleep "$PAGE_RETRY_SECONDS"
  done
  return 1
}

remove_candidate() { docker rm -f "$CANDIDATE" >/dev/null 2>&1; }

# Runs the image beside the live one, where no visitor reaches it. Fails with
# 2 when the trial itself could not run, which says nothing about the image.
try_image() {
  remove_candidate
  docker tag "$1" "$NEXT_TAG" || return 2
  if ! output=$(export "$IMAGE_VAR=$NEXT_TAG" && compose run -d --no-deps --name "$CANDIDATE" "$SERVICE"); then
    log "could not start a trial container: $output"
    remove_candidate
    return 2
  fi
  if [ "$(docker inspect -f '{{.Image}}' "$CANDIDATE" 2>/dev/null)" != "$1" ]; then
    log "the trial ran another image: its compose file must use \${$IMAGE_VAR:-$LIVE_TAG}"
    remove_candidate
    return 2
  fi
  result=0
  wait_healthy "$CANDIDATE" || { result=1; log "the trial container did not become healthy"; }
  for path in $CHECK_PATHS; do
    [ "$result" = 0 ] || break
    page_ok "http://$CANDIDATE:$SITE_PORT$path" || { result=1; log "the trial container failed on $path"; }
  done
  [ "$result" != 0 ] || check_candidate || result=1
  [ "$result" = 0 ] || docker logs --tail 20 "$CANDIDATE" 2>&1 | sed 's/^/trial: /'
  remove_candidate
  return "$result"
}

# What a service needs beyond its pages loading, in its SERVICE_FILE.
check_candidate() { :; }
try_candidate() { try_image "$1"; }

# Total and 5xx requests the proxy has answered for the site. Fails when it
# doesn't say.
counts() {
  metrics=$(wget -q -T 10 -O - "$METRICS_URL" 2>/dev/null) || return 1
  echo "$metrics" | awk -v hosts="$SITE_HOST" '
    BEGIN { n = split(hosts, host, " ") }
    /^caddy_http_request_duration_seconds_count\{/ {
      ours = 0
      for (i = 1; i <= n; i++) if (index($0, "host=\"" host[i] "\"")) ours = 1
      if (!ours) next
      found = 1
      total += $NF
      if ($0 ~ /code="5[0-9][0-9]"/) errors += $NF
    }
    END { if (!found) exit 1; printf "%.0f %.0f\n", total, errors }'
}

over_limit() { # errors, total
  [ $(($1 * 100)) -gt $(($2 * MAX_ERROR_PERCENT)) ]
}

# Remembers the counts from 5 to 10 minutes ago, to tell errors a release
# brings from errors that were there before it.
older='' recent='' noted_at=0
note_counts() {
  [ $(($(date +%s) - noted_at)) -ge "$BASELINE_SECONDS" ] || return 0
  older=$recent recent=$(counts) noted_at=$(date +%s)
}
forget_counts() { older='' recent='' noted_at=0; }
already_failing() {
  from=${older:-$recent}
  [ -n "$from" ] && to=$(counts) || return 1
  was_errors=$((${to#* } - ${from#* })) was_total=$((${to% *} - ${from% *}))
  [ "$was_errors" -ge "$MIN_ERRORS" ] && over_limit "$was_errors" "$was_total"
}
judge_errors=1

# Watches the live image until it is proven, undone or replaced by a newer one.
# A step that touches an API outage doesn't count either way: every version of
# the site fails then.
watch_live() {
  id=$1
  passed=0 failed=0 total=0 errors=0 bad_steps=0 api_was_up='' before='' warned=''
  while [ "$passed" -lt "$WATCH_SECONDS" ]; do
    rest "$WATCH_STEP"
    [ -n "$stopping" ] && return
    [ "$(running_id)" = "$id" ] || return # the main loop puts it right
    after_swap now
    now=$(counts) || now=''
    if [ -z "$now" ] && [ -z "$warned" ]; then
      log "no request counts from the proxy; watching health only"
      warned=1
    fi
    if ! api_up; then
      api_was_up='' failed=0
    elif [ -z "$api_was_up" ]; then
      api_was_up=1 failed=0
    else
      passed=$((passed + WATCH_STEP))
      if keeps_restarting "$CONTAINER"; then
        roll_back "$id" "it keeps restarting"
        return
      fi
      if fetch "http://$CONTAINER:$SITE_PORT$HEALTH_PATH"; then
        failed=0
      elif api_up; then
        failed=$((failed + 1))
      fi
      if [ "$failed" -ge "$MAX_FAILED_CHECKS" ]; then
        roll_back "$id" "not healthy $failed checks in a row"
        return
      fi
      if [ -n "$now" ] && [ -n "$before" ]; then
        step_total=$((${now% *} - ${before% *})) step_errors=$((${now#* } - ${before#* }))
        # Below 0, the proxy restarted and began counting again.
        if [ "$step_total" -ge 0 ] && [ "$step_errors" -ge 0 ]; then
          total=$((total + step_total)) errors=$((errors + step_errors))
          if over_limit "$step_errors" "$step_total"; then bad_steps=$((bad_steps + 1)); fi
        fi
      fi
      if [ -n "$judge_errors" ] && [ "$bad_steps" -ge "$MIN_BAD_STEPS" ] && [ "$errors" -ge "$MIN_ERRORS" ] &&
        over_limit "$errors" "$total"; then
        roll_back "$id" "$errors of $total requests failed"
        return
      fi
    fi
    before=$now
    # One that was tried already waits for the end, or it would start the watch
    # over each time and nothing would ever be proven.
    if newer=$(next_image) && [ "$newer" != "$id" ] && [ "$newer" != "$held" ]; then
      log "newer $NAME $(short "$newer") is waiting; $(short "$id") was fine so far"
      return
    fi
  done
  [ "$(running_id)" = "$id" ] && docker tag "$id" "$GOOD_TAG" || return
  rm -f "$WATCHING"
  log "$NAME $(short "$id") is good"
  delete_old_images
}

delete_old_images() {
  keep="$(image_id "$LIVE_TAG") $(image_id "$GOOD_TAG") $(image_id "$REMOTE_IMAGE")"
  docker rmi "$NEXT_TAG" >/dev/null 2>&1
  sort -u "$SHIPPED" >"$SHIPPED.all"
  : >"$SHIPPED"
  while read -r old; do
    case $keep in
      *"$old"*) echo "$old" >>"$SHIPPED" ;;
      *) docker rmi "$old" >/dev/null 2>&1 ;;
    esac
  done <"$SHIPPED.all"
}

# The image to ship, if there is one that hasn't already failed.
next_image() {
  timeout 120 docker pull -q "$REMOTE_IMAGE" >/dev/null 2>&1 || return 1
  found=$(image_id "$REMOTE_IMAGE") && ! is_bad "$found" || return 1
  [ "$found" != "$held" ] || [ "$(date +%s)" -ge "$held_until" ] || return 1
  echo "$found"
}

release() {
  id=$1
  # Without its notes this could release a bad image again and again.
  if ! echo "$id" >>"$SHIPPED"; then
    log "NOT RELEASED $NAME $(short "$id"): cannot write to $STATE_DIR"
    return
  fi
  if ! api_up; then
    log "the API is down; $NAME $(short "$id") waits"
    return
  fi
  log "trying $NAME $(short "$id")"
  try_candidate "$id"
  case $? in
    0) ;;
    1)
      if api_up; then failed_try "$id" "it failed its checks"; else hold "$id"; fi
      return
      ;;
    *)
      hold "$id"
      return
      ;;
  esac
  [ -n "$stopping" ] && return
  judge_errors=1
  if already_failing; then
    judge_errors=''
    log "requests were failing before $NAME $(short "$id"); judging its health only"
  fi
  before_swap
  previous=$(image_id "$LIVE_TAG")
  watched=$(cat "$WATCHING" 2>/dev/null)
  echo "$id" >"$WATCHING"
  docker tag "$id" "$LIVE_TAG"
  if ! apply_live; then
    # Docker's trouble, not the image's.
    log "$NAME $(short "$id") could not be swapped in; trying again later"
    hold "$id"
    docker tag "$previous" "$LIVE_TAG"
    echo "$watched" >"$WATCHING"
    apply_live || log "THE $(echo "$NAME" | tr '[:lower:]' '[:upper:]') IS DOWN or on another image, and could not be started"
  elif wait_healthy "$CONTAINER" || ! api_up; then
    after_swap
    log "$NAME $(short "$id") is live; watching it for $WATCH_SECONDS seconds"
    watch_live "$id"
  else
    roll_back "$id" "it did not start"
  fi
}

# One look at the service: first finish anything left undone, then ship.
pass() {
  live=$(image_id "$LIVE_TAG")
  if is_bad "$live" && can_go_back; then
    log "$NAME $(short "$live") is live but failed before"
    restore_good
    return
  fi
  if [ "$(running_id)" != "$live" ]; then
    log "the $NAME is not running $(short "$live"); starting it"
    apply_live || log "THE $(echo "$NAME" | tr '[:lower:]' '[:upper:]') IS DOWN or on another image, and could not be started"
    return
  fi
  after_swap
  note_counts
  if id=$(next_image) && [ "$id" != "$live" ]; then
    if take_turn; then
      release "$id"
    elif [ "$id" != "$waiting" ]; then
      waiting=$id
      log "$NAME $(short "$id") waits for another service's release"
    fi
  fi
  # Cut short by a restart, or by a newer image that then failed its trial.
  current=$(running_id)
  if [ -z "$stopping" ] && [ -n "$current" ] && [ "$(cat "$WATCHING" 2>/dev/null)" = "$current" ]; then
    if [ "$current" = "$(image_id "$GOOD_TAG")" ]; then
      rm -f "$WATCHING"
    else
      take_turn # if it's free; a release that is already live is watched anyway
      watch_live "$current"
    fi
  fi
}
waiting=''

main() {
  mkdir -p "$STATE_DIR" && touch "$BAD" "$ATTEMPTS" "$SHIPPED" || exit 1
  remove_candidate
  if ! image_id "$LIVE_TAG" >/dev/null; then
    current=$(running_id)
    [ -n "$current" ] || { log "$CONTAINER is not running and no image is tagged $LIVE_TAG"; exit 1; }
    docker tag "$current" "$LIVE_TAG"
  fi
  if ! image_id "$GOOD_TAG" >/dev/null; then
    live=$(image_id "$LIVE_TAG")
    if is_bad "$live" || [ "$(cat "$WATCHING" 2>/dev/null)" = "$live" ]; then
      log "there is no last good image, and the live one is not proven"
    else
      docker tag "$LIVE_TAG" "$GOOD_TAG"
    fi
  fi
  log "started; live $NAME is $(short "$(image_id "$LIVE_TAG")")"
  api_up || log "the API does not answer $API_CHECK; nothing is released until it does"
  while [ -z "$stopping" ]; do
    pass
    # Kept while a watch is to go on, with the same image or after a newer one.
    [ "$(cat "$WATCHING" 2>/dev/null)" = "$(running_id)" ] || end_turn
    [ "${ONCE:-}" = 1 ] && return
    rest "$POLL_SECONDS"
  done
  log "stopped"
}

# shellcheck source=/dev/null
[ -z "$SERVICE_FILE" ] || . "$SERVICE_FILE"
[ -z "$LOCK_FILE" ] || exec 9>"$LOCK_FILE"
# On one line, so the shell doesn't read on in a file that changed meanwhile.
main; exit
