#!/usr/bin/env bash
set -euo pipefail

relock=$1
check=$2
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
elif [[ "$relock" != success ]]; then
  verdict="Broken: Jedit could not be regenerated for these commits (relock ${relock})."
else
  verdict="Broken: Jedit's suite fails on these commits (check ${check})."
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
