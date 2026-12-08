#!/usr/bin/env bash
# PreToolUse hook for the reviewer subagent (.claude/agents/reviewer.md).
# An agent file cannot limit Bash to some commands, so this hook allows only
# read-only git and gh commands, with no shell operators or output files.
set -uo pipefail

input=$(cat)
cmd=$(python3 -c '
import json, sys
print(json.loads(sys.argv[1]).get("tool_input", {}).get("command", ""))
' "$input" 2>/dev/null) || cmd=""

allowed='^(git( -C [^ ]+)? (diff|log|show|merge-base|rev-parse|status|blame)|gh (issue view|pr view|pr diff))( |$)'
forbidden='[;&|<>`]|\$\(|--output|--ext-diff|--textconv'

if [[ $cmd =~ $allowed ]] && ! [[ $cmd =~ $forbidden ]]; then
  exit 0
fi
echo "The reviewer is read-only: Bash is limited to git diff/log/show/merge-base/rev-parse/status/blame and gh issue/pr view, without pipes or redirection. Use Read, Grep and Glob for everything else." >&2
exit 2
