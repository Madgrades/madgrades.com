#!/usr/bin/env bash
# Repo conventions no compiler or linter checks. check.sh, CI and people run
# this same script.
#   1. No source file over 1,000 lines. Generated code is gitignored, so it
#      is never counted; vendored skills are left out.
#   2. No grab-bag names for source files or folders (util, helpers, common).
#   3. No em-dash (U+2014) in any text file.
#   4. No secret files (.env, keys, keystores).
#   5. Every GitHub action pinned to a full commit SHA.
# A path with a good reason goes in scripts/dev/conventions-allow.txt.
#
# Usage: scripts/dev/check-conventions.sh
# Exit status: 0 ok, 1 a rule is broken, 2 the check could not run.
set -euo pipefail

cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 2
max_lines=1000
status=0
scanned=0
vendored=':(exclude,glob)**/.claude/skills/**'

files=$(mktemp)
trap 'rm -f "$files"' EXIT
git ls-files -z --cached --others --exclude-standard -- . "$vendored" >"$files" || exit 2

# Exceptions: "<rule> <path or glob>  # reason"; * also crosses folders, so
# "em-dash records/*" covers all of records/. One that no longer excuses anything
# fails, so the list only holds what is needed.
allow_file=scripts/dev/conventions-allow.txt
declare -A allowed=() used=()
if [[ -f $allow_file ]]; then
  while read -r rule path mark reason; do
    [[ -z $rule || $rule == \#* ]] && continue
    if [[ $mark != "#" || -z $reason ]]; then
      echo "$allow_file: '$rule $path' needs a reason: <rule> <path>  # why" >&2
      status=1
    fi
    allowed["$rule $path"]=1
  done <"$allow_file"
fi

broken() {
  local rule=$1 path=$2 message=$3 entry excused=false
  for entry in "${!allowed[@]}"; do
    # shellcheck disable=SC2053 # a glob on purpose
    if [[ "$rule $path" == $entry ]]; then
      used["$entry"]=1
      excused=true
    fi
  done
  $excused && return
  echo "$path: $message [$rule]" >&2
  status=1
}

# The UTF-8 bytes of U+2014, so the match does not depend on the locale.
em_dash=$'\xe2\x80\x94'

while IFS= read -r -d '' file; do
  [[ -f $file && ! -L $file ]] || continue
  scanned=$((scanned + 1))
  name=${file##*/}
  case $name in
    .env.example | .env.sample | .env.template) ;;
    .env | .env.* | *.pem | *.p12 | *.jks | *.keystore)
      broken secret "$file" "a secret file; keep it out of git and gitignore it"
      ;;
    *) ;;
  esac
  case $file in
    *.rs | *.ts | *.tsx | *.js | *.jsx | *.mts | *.css | *.html | *.astro | *.dart | *.py | *.sh | *.sql | *.proto)
      lines=$(wc -l <"$file")
      if ((lines > max_lines)); then
        broken length "$file" "$lines lines, over $max_lines; split it along a real seam"
      fi
      if [[ /${file%%.*}/ =~ /(util|utils|helper|helpers|common|misc)/ ]]; then
        broken name "$file" "'${BASH_REMATCH[1]}' says nothing; name it for what it holds"
      fi
      ;;
    .github/workflows/*.yml | .github/workflows/*.yaml)
      if grep -nE '^[^#]*uses:[[:space:]]*[^.[:space:]][^@[:space:]]*@' "$file" | grep -vE '@[0-9a-f]{40}([[:space:]]|$)' >&2; then
        broken pin "$file" "pin the action to a full commit SHA, with the tag in a comment"
      fi
      ;;
    *) ;;
  esac
  if LC_ALL=C grep -nIHF -- "$em_dash" "$file" >&2; then
    broken em-dash "$file" "em-dash; use a period, a colon or a comma"
  fi
done <"$files"

for entry in "${!allowed[@]}"; do
  if [[ -z ${used[$entry]:-} ]]; then
    echo "$allow_file: '$entry' is no longer needed; remove it" >&2
    status=1
  fi
done
if ((scanned == 0)); then
  echo "check-conventions: scanned no files" >&2
  exit 2
fi
exit "$status"
