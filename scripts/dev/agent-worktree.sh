#!/usr/bin/env bash
# Creates a ready-to-use worktree for a coding agent: a new branch from
# origin/main, shared dependency folders linked instead of installed, and
# the setup commands (generated code) run. Settings: scripts/dev/worktree.conf.
#
# Usage: scripts/dev/agent-worktree.sh <dir> <new-branch> [base=origin/main]
# Env: SHARED_MODULES_ROOT, a worktree kept only for its installs. Without
# it, linked folders are skipped and the worktree needs its own install.
set -euo pipefail

usage="usage: agent-worktree.sh <dir> <new-branch> [base]"
dir=${1:?$usage}
branch=${2:?$usage}
base=${3:-origin/main}
repo=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)

SHARED_LINKS=()
SETUP_COMMANDS=()
# shellcheck source-path=SCRIPTDIR source=worktree.conf
source "$repo/scripts/dev/worktree.conf"

# Idle worktrees' build output fills the disk the CI runner shares.
"$repo/scripts/dev/prune-worktrees.sh" || echo "prune-worktrees.sh failed; continuing" >&2

git -C "$repo" fetch -q origin
git -C "$repo" worktree add -q -B "$branch" "$dir" "$base"
cd "$dir"

# Never run an install through these links: the package manager replaces
# the link and empties the shared folder. A branch that changes
# dependencies removes the link and installs its own.
for link in "${SHARED_LINKS[@]}"; do
  if [[ -n ${SHARED_MODULES_ROOT:-} && -d $SHARED_MODULES_ROOT/$link ]]; then
    ln -s "$SHARED_MODULES_ROOT/$link" "$link"
  else
    echo "no shared copy of $link; install it in this worktree" >&2
  fi
done

for command in "${SETUP_COMMANDS[@]}"; do
  bash -c "$command"
done
echo "ready: $dir on $branch"
