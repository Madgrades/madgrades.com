#!/usr/bin/env bash
# Whether v2 differs between two commits: anything under v2/, or what builds
# and checks it. Exits 0 when it does, 1 when it doesn't and 2 when git can't
# compare them.
set -euo pipefail

files=$(git diff --name-only "$1" "$2" --) || exit 2
grep -E '^(v2/|\.github/workflows/v2\.yml$|\.github/actions/v2-changed/)' <<<"$files"
