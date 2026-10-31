#!/usr/bin/env bash
# Usage: report-drift.sh RELOCK CHECK JEDIT ECHO EDICT RUN_URL
# Run from the warpspace checkout; RELOCK and CHECK are CI step outcomes.
set -euo pipefail

relock=${1:-not-run}
check=${2:-not-run}
jedit=$3
echo_commit=$4
edict=$5
run=$6
title='Jim on Echo and Edict main'

if [[ "$relock" == success && "$check" == success ]]; then
  if git -C ../jedit diff --quiet; then
    verdict='Proven, and Jedit main is already pinned to these commits.'
  else
    verdict='Proven. Jedit main needs the relock patch from this run before the lock can select these commits.'
  fi
elif [[ "$relock" == failure ]]; then
  verdict="Broken: Jedit could not be regenerated for these commits (relock ${relock})."
elif [[ "$relock" == success && "$check" == failure ]]; then
  verdict="Broken: Jedit's suite fails on these commits (check ${check})."
else
  verdict="Inconclusive: compatibility was not established (relock ${relock}, check ${check})."
fi

body_file=$(mktemp "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/jim-drift.XXXXXX")
trap 'rm -f "$body_file"' EXIT
printf '%s\n\nJedit `%s`, Echo `%s`, Edict `%s`\n\nRun: %s\n' \
  "$verdict" "$jedit" "$echo_commit" "$edict" "$run" > "$body_file"
number=$(gh issue list --state open --search "in:title \"$title\"" --json number,title \
  --jq '[.[] | select(.title == "Jim on Echo and Edict main")][0].number // empty')
if [[ -n "$number" ]]; then
  gh issue edit "$number" --body-file "$body_file"
else
  gh issue create --title "$title" --body-file "$body_file"
fi
