#!/usr/bin/env bash
# Claude Code PreToolUse hook for Edit and Write (.claude/settings.json).
# Blocks edits to the paths listed in .claude/protected-paths: generated
# code always, and "merged" paths (migrations) once they exist on
# origin/main. Exit 2 blocks the edit and shows the reason to Claude.
set -uo pipefail

input=$(cat)
file=$(python3 -c '
import json, sys
print(json.loads(sys.argv[1]).get("tool_input", {}).get("file_path", ""))
' "$input" 2>/dev/null) || exit 0
[[ -n $file ]] || exit 0

# The file may not exist yet, so find the repo from its nearest existing parent.
dir=$(dirname "$file")
while [[ ! -d $dir ]]; do
  dir=$(dirname "$dir")
done
root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || exit 0
rel=${file#"$root"/}
config=$root/.claude/protected-paths
[[ -f $config ]] || exit 0

while read -r kind pattern _; do
  [[ -z $kind || $kind == \#* ]] && continue
  # The pattern is a glob on purpose; a leading **/ also matches at the root.
  # shellcheck disable=SC2053
  [[ $rel == $pattern || $rel == ${pattern#\*\*/} ]] || continue
  case $kind in
    generated)
      echo "Blocked: $rel is generated and is overwritten on the next run. Change its source and regenerate instead." >&2
      exit 2
      ;;
    merged)
      if git -C "$root" cat-file -e "origin/main:$rel" 2>/dev/null; then
        echo "Blocked: $rel is already on origin/main, so it may already have run in production, and the database rejects an applied migration whose checksum changed. Add a new one instead." >&2
        exit 2
      fi
      ;;
    *) : ;;
  esac
done <"$config"
exit 0
