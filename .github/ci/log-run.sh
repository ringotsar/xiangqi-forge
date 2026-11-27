#!/usr/bin/env bash
# Runs a command, keeps its output for the failure summary, and preserves its exit status.
#
# Usage: log-run.sh <name> <command> [args...]
#
# The status of the command itself is what decides whether the step fails: a bare `cmd | tee file`
# would report tee's status, and every failing check would pass silently.
set -euo pipefail

if [ "$#" -lt 2 ]; then
  echo "usage: log-run.sh <name> <command> [args...]" >&2
  exit 2
fi

name=$1
shift

mkdir -p .ci-logs

set +e
"$@" 2>&1 | tee ".ci-logs/${name}.log"
status=${PIPESTATUS[0]}
exit "$status"
