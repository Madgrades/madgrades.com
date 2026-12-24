#!/usr/bin/env bash
# The one command for "is this change good so far?". Runs the checks listed
# in .claude/fast-checks, at the same time, for the files this branch
# changed. The Stop hook runs it at the end of every agent turn; people run
# it by hand.
#
# Usage: scripts/dev/check.sh [--all]
#   --all  every check, whatever changed
# Env: CHECK_BUDGET_SECONDS, when to say the checks got slow (default 60).
# Exit status: 0 no check failed, 1 a check failed, 2 the checks could not
# start, 3 none failed but a tool was missing, so not everything ran.
set -uo pipefail

all=false
case ${1:-} in
  "") ;;
  --all) all=true ;;
  *) echo "usage: check.sh [--all]" >&2; exit 2 ;;
esac

root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel) || exit 2
cd "$root" || exit 2
config=.claude/fast-checks
[[ -f $config ]] || { echo "check: no $config" >&2; exit 2; }
budget=${CHECK_BUDGET_SECONDS:-60}

# Files changed against the branch point, plus uncommitted and untracked
# ones. Before the first commit, every file counts.
if $all; then
  changed=$(git ls-files --cached --others --exclude-standard)
elif base=$(git merge-base HEAD origin/main 2>/dev/null); then
  changed=$(git diff --name-only "$base"; git ls-files --others --exclude-standard)
elif git rev-parse --verify -q HEAD >/dev/null; then
  changed=$(git diff --name-only HEAD; git ls-files --others --exclude-standard)
else
  changed=$(git ls-files --cached --others --exclude-standard)
fi
# Vendored skills and rules under .claude/ are not the project's code.
changed=$(grep -v '^\.claude/' <<<"$changed" || true)
[[ -n $changed ]] || { echo "check: nothing changed"; exit 0; }

matches() {
  local pattern=$1 file
  while IFS= read -r file; do
    # The pattern is a glob on purpose; a leading **/ also matches at the root.
    # shellcheck disable=SC2053
    if [[ $file == $pattern || $file == ${pattern#\*\*/} ]]; then
      return 0
    fi
  done <<<"$changed"
  return 1
}

# Two globs can name the same command (.ts and .tsx); it runs once.
declare -A seen=()
commands=()
while read -r pattern command; do
  [[ -z $pattern || $pattern == \#* || -n ${seen[$command]:-} ]] && continue
  matches "$pattern" || continue
  seen[$command]=1
  commands+=("$command")
done <"$config"

results=$(mktemp -d) || exit 2
trap 'rm -rf "$results"' EXIT
started=$SECONDS
for i in "${!commands[@]}"; do
  (
    begin=$SECONDS
    bash -c "${commands[i]}" >"$results/$i.out" 2>&1 </dev/null
    echo "$? $((SECONDS - begin))" >"$results/$i.status"
  ) &
done
wait
total=$((SECONDS - started))

failed=0
skipped=0
for i in "${!commands[@]}"; do
  read -r status took <"$results/$i.status"
  case $status in
    0) echo "ok       ${took}s  ${commands[i]}" ;;
    127) echo "SKIPPED  ${commands[i]} (tool not installed)"; skipped=1 ;;
    *)
      echo "FAILED   ${took}s  ${commands[i]}"
      tail -n 60 "$results/$i.out" | sed 's/^/  /'
      failed=1
      ;;
  esac
done
if ((total > budget)); then
  echo "SLOW: ${total}s, over the ${budget}s budget. Speed up the slowest check, or move it to CI."
fi
((failed)) && exit 1
((skipped)) && exit 3
exit 0
