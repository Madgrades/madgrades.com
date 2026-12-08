#!/usr/bin/env bash
# Frees disk on the dev machine, which the self-hosted CI runner shares.
# Removes worktrees of this repo that are idle and merged into origin/main,
# deletes the build output (BUILD_DIRS in scripts/dev/worktree.conf) of the
# other idle worktrees, then warns when free space is low.
# scripts/dev/agent-worktree.sh runs it before making a new worktree.
#
# A worktree is idle when no file in it (build output included) changed
# within the idle window and no process of ours has its working directory
# inside it. It never removes the main checkout, the shared modules
# worktree or any in PROTECTED_WORKTREES, and it reports instead of removing
# a merged worktree with uncommitted tracked changes.
#
# Usage: scripts/dev/prune-worktrees.sh [--dry-run]
# Env: PRUNE_IDLE_MINUTES (default 120), MIN_FREE_GB (default 20),
#      PROTECTED_WORKTREES (colon-separated paths), SHARED_MODULES_ROOT.
# shellcheck disable=SC2310,SC2312 # predicates are called as conditions on purpose, and a git that fails here lists nothing, so nothing is pruned
set -euo pipefail

dry_run=false
if [[ ${1:-} == --dry-run ]]; then
  dry_run=true
fi
idle_minutes=${PRUNE_IDLE_MINUTES:-120}
min_free_gb=${MIN_FREE_GB:-20}
repo=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)

BUILD_DIRS=()
# shellcheck source-path=SCRIPTDIR source=worktree.conf
source "$repo/scripts/dev/worktree.conf"

mapfile -t worktrees < <(git -C "$repo" worktree list --porcelain | sed -n 's/^worktree //p')
main_checkout=${worktrees[0]:-$repo}
IFS=: read -r -a protected <<<"${PROTECTED_WORKTREES:-}"
protected+=("$main_checkout" "${SHARED_MODULES_ROOT:-}")

# Working directories of our own processes; other users' are unreadable.
busy_dirs=$(
  for cwd in /proc/[0-9]*/cwd; do
    readlink "$cwd" 2>/dev/null || true
  done | sort -u
)

is_busy() {
  local dir=$1
  grep -qxF -e "$dir" <<<"$busy_dirs" || grep -qF -e "$dir/" <<<"$busy_dirs"
}

# Prints the first file changed within the idle window, if any. .git is
# skipped (every fetch touches it), symlinks are not followed, and find
# stops at the first match, so an active worktree answers fast.
recent_change() {
  find "$1" -path "$1/.git" -prune -o -mmin "-$idle_minutes" -print -quit
}

is_protected() {
  local dir=${1%/} keep
  for keep in "${protected[@]}"; do
    if [[ -n $keep && $dir == "${keep%/}" ]]; then
      return 0
    fi
  done
  return 1
}

# Merged when the branch is an ancestor of origin/main, or when its squash
# merge landed: git cherry marks a single commit with the branch's whole
# diff as already upstream ("-").
is_merged() {
  local dir=$1 base squash
  if git -C "$dir" merge-base --is-ancestor HEAD origin/main 2>/dev/null; then
    return 0
  fi
  base=$(git -C "$dir" merge-base HEAD origin/main 2>/dev/null) || return 1
  squash=$(git -C "$dir" commit-tree "HEAD^{tree}" -p "$base" -m squash) || return 1
  [[ $(git -C "$dir" cherry origin/main "$squash" 2>/dev/null) == "- "* ]]
}

# Idle means not busy and nothing changed recently. A scan that fails says
# nothing about activity, so stop rather than take the worktree for idle.
is_idle() {
  local dir=$1 recent
  if is_busy "$dir"; then
    return 1
  fi
  recent=$(recent_change "$dir") || {
    echo "Could not scan worktree activity: $dir" >&2
    exit 1
  }
  [[ -z $recent ]]
}

git -C "$repo" fetch --quiet origin main 2>/dev/null || echo "could not fetch origin/main; merge checks use the local copy" >&2

for worktree in "${worktrees[@]}"; do
  if is_protected "$worktree" || [[ ! -d $worktree ]]; then
    continue
  fi
  if ! is_idle "$worktree" || ! is_merged "$worktree"; then
    continue
  fi
  if ! git -C "$worktree" diff --quiet HEAD 2>/dev/null; then
    echo "kept $worktree: merged but has uncommitted tracked changes"
    continue
  fi
  if $dry_run; then
    echo "would remove merged worktree $worktree"
  else
    git -C "$repo" worktree remove --force "$worktree"
    echo "removed merged worktree $worktree"
  fi
done

mapfile -t worktrees < <(git -C "$repo" worktree list --porcelain | sed -n 's/^worktree //p')
for worktree in "${worktrees[@]}"; do
  if is_protected "$worktree" || [[ ! -d $worktree ]]; then
    continue
  fi
  for build_dir in "${BUILD_DIRS[@]}"; do
    target=$worktree/$build_dir
    if [[ ! -d $target ]] || ! is_idle "$worktree"; then
      continue
    fi
    size=$(du -sh "$target" 2>/dev/null | cut -f1)
    if $dry_run; then
      echo "would delete $target ($size)"
    else
      rm -rf "$target"
      echo "deleted $target ($size)"
    fi
  done
done

free_gb=$(df --output=avail -BG "$HOME" | tail -n 1 | tr -dc '0-9')
if ((free_gb < min_free_gb)); then
  echo "WARNING: ${free_gb} GB free on $(df --output=target "$HOME" | tail -n 1), under ${min_free_gb} GB." >&2
  echo "Remove finished worktrees (git worktree remove) or their build output." >&2
fi
