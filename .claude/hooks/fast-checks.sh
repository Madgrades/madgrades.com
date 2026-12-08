#!/usr/bin/env bash
# Claude Code Stop hook (.claude/settings.json). Runs the fast checks in
# .claude/fast-checks for the areas this branch changed, so a turn cannot
# end on a broken typecheck or build. Slow suites stay in CLAUDE.md
# "Before you say done" and CI.
#
# Exit 2 sends the failures on stderr back to Claude to fix. On the retry
# (stop_hook_active) it exits 0 with a systemMessage instead, so it never
# loops. A check whose tool is missing is reported as skipped, never
# counted as a pass.
#
# Run by hand: echo '{}' | .claude/hooks/fast-checks.sh
set -uo pipefail

input=$(cat)
retrying=false
if [[ $input =~ \"stop_hook_active\"[[:space:]]*:[[:space:]]*true ]]; then
  retrying=true
fi

root=$(git -C "${CLAUDE_PROJECT_DIR:-$PWD}" rev-parse --show-toplevel 2>/dev/null) || exit 0
cd "$root" || exit 0
config=.claude/fast-checks
[[ -f $config ]] || exit 0

# Files changed against the branch point, plus uncommitted and untracked
# ones. Before the first commit, every file counts.
if base=$(git merge-base HEAD origin/main 2>/dev/null); then
  changed=$(git diff --name-only "$base"; git ls-files --others --exclude-standard)
elif git rev-parse --verify -q HEAD >/dev/null; then
  changed=$(git diff --name-only HEAD; git ls-files --others --exclude-standard)
else
  changed=$(git ls-files --cached --others --exclude-standard)
fi
# Vendored skills and rules under .claude/ are not the project's code.
changed=$(grep -v '^\.claude/' <<<"$changed" || true)
[[ -n $changed ]] || exit 0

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

failures=""
skipped=""
while read -r pattern command; do
  [[ -z $pattern || $pattern == \#* ]] && continue
  matches "$pattern" || continue
  output=$(bash -c "$command" 2>&1)
  status=$?
  if ((status == 127)); then
    skipped+="- $command (tool not installed)"$'\n'
  elif ((status != 0)); then
    failures+="\$ $command"$'\n'"$(tail -n 60 <<<"$output")"$'\n\n'
  fi
done <"$config"

notice() {
  python3 -c 'import json, sys; print(json.dumps({"systemMessage": sys.argv[1][:4000]}))' "$1" 2>/dev/null ||
    echo "$1" >&2
}

if [[ -n $failures ]]; then
  if $retrying; then
    notice "Fast checks still failing:"$'\n'"$failures$skipped"
    exit 0
  fi
  {
    echo "Fast checks failed for the areas this branch changed. Fix these before finishing:"
    echo
    printf '%s' "$failures" | head -c 6000
    if [[ -n $skipped ]]; then
      printf 'Skipped:\n%s' "$skipped"
    fi
  } >&2
  exit 2
fi
if [[ -n $skipped ]]; then
  notice "Fast checks skipped, not passed:"$'\n'"$skipped"
fi
exit 0
