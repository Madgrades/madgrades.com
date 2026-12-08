#!/usr/bin/env bash
# Prints main's latest completed CI run: commit, conclusion, failed jobs and
# link. Main's pushes share one concurrency group, so most queued runs are
# cancelled by the next push and only a few finish; this reads the newest one
# that did, so a red main does not go unseen.
#
# Usage: scripts/dev/main-ci.sh
# Exit status: 0 green (or no finished run yet), 1 red, 2 GitHub query failed.
set -euo pipefail

repo=${MAIN_CI_REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}
workflow=${MAIN_CI_WORKFLOW:-ci.yml}
runs_query='first(.workflow_runs[]
  | select(.event == "push" or .event == "workflow_dispatch")
  | select(.conclusion != "cancelled" and .conclusion != "skipped"))
  | [.id, .conclusion, .head_sha[:8], .html_url,
     ((.display_title // .head_commit.message) | split("\n")[0])]
  | join("\t")'

if ! run=$(gh api "repos/$repo/actions/workflows/$workflow/runs?branch=main&status=completed&per_page=50" -q "$runs_query"); then
  echo "main CI: GitHub query failed" >&2
  exit 2
fi
if [[ -z $run ]]; then
  echo "main CI: no completed run among main's last 50"
  exit 0
fi

IFS=$'\t' read -r id conclusion sha url title <<<"$run"
if [[ $conclusion == success ]]; then
  echo "main CI: green at $sha $title"
  echo "$url"
  exit 0
fi

if ! failed=$(gh api "repos/$repo/actions/runs/$id/jobs?per_page=100" -q '.jobs[] | select(.conclusion == "failure" or .conclusion == "timed_out") | .name'); then
  echo "main CI: GitHub query failed" >&2
  exit 2
fi
echo "main CI: RED ($conclusion) at $sha $title"
if [[ -n $failed ]]; then
  # shellcheck disable=SC2312 # informational
  echo "failed jobs: $(paste -sd, - <<<"$failed" | sed 's/,/, /g')"
fi
echo "$url"
exit 1
