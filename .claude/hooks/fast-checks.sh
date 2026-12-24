#!/usr/bin/env bash
# Claude Code Stop hook (.claude/settings.json). Runs scripts/dev/check.sh,
# so a turn cannot end on a broken typecheck or build. Slow suites stay in
# CLAUDE.md "Before you say done" and CI.
#
# Exit 2 sends the failures on stderr back to Claude to fix. On the retry
# (stop_hook_active) it exits 0 with a systemMessage instead, so it never
# loops. A skipped check is reported, never counted as a pass.
#
# Run by hand: echo '{}' | .claude/hooks/fast-checks.sh
set -uo pipefail

input=$(cat)
retrying=false
if [[ $input =~ \"stop_hook_active\"[[:space:]]*:[[:space:]]*true ]]; then
  retrying=true
fi

root=$(git -C "${CLAUDE_PROJECT_DIR:-$PWD}" rev-parse --show-toplevel 2>/dev/null) || exit 0
[[ -x $root/scripts/dev/check.sh ]] || exit 0

notice() {
  python3 -c 'import json, sys; print(json.dumps({"systemMessage": sys.argv[1][:4000]}))' "$1" 2>/dev/null ||
    echo "$1" >&2
}

output=$("$root/scripts/dev/check.sh" 2>&1)
status=$?
if ((status == 1 || status == 2)); then
  if $retrying; then
    notice "Fast checks still failing:"$'\n'"$output"
    exit 0
  fi
  {
    echo "Fast checks failed for the areas this branch changed. Fix these before finishing:"
    echo
    head -c 6000 <<<"$output"
  } >&2
  exit 2
fi
if ((status == 3)) || grep -q '^SLOW' <<<"$output"; then
  notice "$(grep '^SKIPPED\|^SLOW' <<<"$output")"
fi
exit 0
