#!/usr/bin/env bash
# Checks a repo against the level it declares in its .bootstrap file. What
# each level needs is in levels.tsv beside this script.
#
#   level basic|production|critical   how much it hurts when this breaks
#   parallel                          several agents work on it at once
#   own <item> <path>  # why    the repo does this its own way, there
#   skip <item>  # why          the repo does without it
#
# Usage: check-level.sh [--level <level>] [--parallel] [--ref <git ref>]
#                       [<repo>...]
#   Default: this repo, its files as they are now. Run bootstrap's copy with
#   other folders to compare several repos at once.
# Exit status: 0 everything is there, 1 something is missing, 2 bad use.
set -uo pipefail

table=$(cd "$(dirname "$0")" && pwd)/levels.tsv
level_flag=""
parallel_flag=false
ref=""
repos=()
while (($# > 0)); do
  case $1 in
    --level) level_flag=${2:?--level needs a value}; shift 2 ;;
    --parallel) parallel_flag=true; shift ;;
    --ref) ref=${2:?--ref needs a value}; shift 2 ;;
    -*) echo "usage: check-level.sh [--level <level>] [--parallel] [--ref <git ref>] [<repo>...]" >&2; exit 2 ;;
    *) repos+=("$1"); shift ;;
  esac
done
((${#repos[@]} > 0)) || repos=("$(git -C "$(dirname "$0")" rev-parse --show-toplevel)")

rank() {
  case $1 in
    basic) echo 1 ;;
    production) echo 2 ;;
    critical) echo 3 ;;
    *) echo 0 ;;
  esac
}

# The files of $repo, and one file's text, at $ref or as they are now.
list_files() {
  if [[ -n $ref ]]; then
    git -C "$repo" ls-tree -r --name-only "$ref"
  else
    git -C "$repo" ls-files --cached --others --exclude-standard
  fi
}
read_file() {
  if [[ -n $ref ]]; then
    git -C "$repo" show "$ref:$1"
  else
    cat "$repo/$1"
  fi
}

# Prints the repo's files that match one of the "|" separated globs.
find_files() {
  local globs glob file
  IFS='|' read -ra globs <<<"$1"
  while IFS= read -r file; do
    for glob in "${globs[@]}"; do
      # shellcheck disable=SC2053 # a glob on purpose
      if [[ $file == $glob ]]; then
        echo "$file"
      fi
    done
  done <<<"$files"
}

# met <test> <where> <pattern>
met() {
  local found file text jobs timeouts
  found=$(find_files "$2")
  # With no workflows at all, the ci item says so; timeouts would repeat it.
  [[ -n $found ]] || { [[ $1 == timeouts ]]; return; }
  case $1 in
    path) return 0 ;;
    grep)
      while IFS= read -r file; do
        text=$(read_file "$file")
        grep -qE -- "$3" <<<"$text" && return 0
      done <<<"$found"
      return 1
      ;;
    timeouts)
      while IFS= read -r file; do
        text=$(read_file "$file")
        jobs=$(grep -cE '^[[:space:]]+runs-on:' <<<"$text")
        timeouts=$(grep -cE '^    timeout-minutes:' <<<"$text")
        ((timeouts >= jobs)) || return 1
      done <<<"$found"
      return 0
      ;;
    *) echo "levels.tsv: unknown test $1" >&2; exit 2 ;;
  esac
}

result=0
problem() {
  echo "  $1"
  problems=$((problems + 1))
}

for repo in "${repos[@]}"; do
  name=$(basename "$(cd "$repo" && pwd)")
  files=$(list_files) || exit 2
  problems=0
  level=""
  parallel=$parallel_flag
  declare -A own=() skip=() known=()
  notes=""
  if grep -qx '.bootstrap' <<<"$files"; then
    while read -r word item rest; do
      [[ -z $word || $word == \#* ]] && continue
      case $word in
        level) level=$item ;;
        parallel) parallel=true ;;
        own)
          own[$item]=${rest%%[[:space:]]*}
          [[ $rest == *"# "?* ]] || notes+="own $item needs a reason: own <item> <path>  # why"$'\n'
          ;;
        skip)
          skip[$item]=1
          [[ $rest == "# "?* ]] || notes+="skip $item needs a reason: skip <item>  # why"$'\n'
          ;;
        *) notes+="unknown line in .bootstrap: $word $item"$'\n' ;;
      esac
    done < <(read_file .bootstrap)
  fi
  declared=$level
  level=${level_flag:-$level}
  wanted=$(rank "$level")
  if ((wanted == 0)); then
    echo "$name: no level. Add a .bootstrap file with: level basic, production or critical"
    result=1
    continue
  fi
  $parallel && level+=", parallel"
  echo "$name: $level$([[ -n $declared ]] || echo " (not declared in .bootstrap)")"

  while IFS=$'\t' read -r needs item test where pattern fix; do
    [[ -z $needs || $needs == \#* ]] && continue
    known[$item]=1
    if [[ $needs == parallel ]]; then
      $parallel || continue
    elif (($(rank "$needs") > wanted)); then
      continue
    fi
    if [[ -n ${own[$item]:-} ]]; then
      if ! grep -qxF -- "${own[$item]}" <<<"$files"; then
        problem "$item: .bootstrap points at ${own[$item]}, which does not exist"
      fi
    elif met "$test" "$where" "$pattern"; then
      if [[ -n ${skip[$item]:-} ]]; then
        problem "$item: it is there now; remove its skip line from .bootstrap"
      fi
    elif [[ -z ${skip[$item]:-} ]]; then
      problem "$item: $fix"
    fi
  done <"$table"
  while IFS= read -r note; do
    [[ -z $note ]] || problem "$note"
  done <<<"$notes"
  for item in "${!own[@]}" "${!skip[@]}"; do
    [[ -n ${known[$item]:-} ]] || problem "$item: no such item in levels.tsv"
  done

  if ((problems == 0)); then
    echo "  everything is there"
  else
    result=1
  fi
  unset own skip known
done
exit "$result"
