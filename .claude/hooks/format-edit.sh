#!/usr/bin/env bash
# Claude Code PostToolUse hook for Edit and Write (.claude/settings.json).
# Runs the formatter listed in .claude/format-on-edit for the edited file,
# so the format check in CI never fails on agent edits.
set -uo pipefail

input=$(cat)
file=$(python3 -c '
import json, sys
print(json.loads(sys.argv[1]).get("tool_input", {}).get("file_path", ""))
' "$input" 2>/dev/null) || exit 0
[[ -f $file ]] || exit 0
root=$(git -C "$(dirname "$file")" rev-parse --show-toplevel 2>/dev/null) || exit 0
rel=${file#"$root"/}
config=$root/.claude/format-on-edit
[[ -f $config ]] || exit 0

while read -r pattern command; do
  [[ -z $pattern || $pattern == \#* ]] && continue
  # The pattern is a glob on purpose; a leading **/ also matches at the root.
  # shellcheck disable=SC2053
  [[ $rel == $pattern || $rel == ${pattern#\*\*/} ]] || continue
  # A syntax error makes the formatter fail; the Stop hook reports it.
  (cd "$root" && bash -c "$command \"\$1\"" _ "$rel" >/dev/null 2>&1) || true
done <"$config"
exit 0
