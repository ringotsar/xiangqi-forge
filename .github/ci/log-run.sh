#!/usr/bin/env bash
# Runs a command, keeps its output for the failure summary when it fails,
# and preserves its exit status.
#
# Usage:
#   log-run.sh <name> <command> [args...]
#   log-run.sh --quiet <name> <command> [args...]
#
# The status of the command itself decides whether the step fails: a bare
# `cmd | tee file` would report tee's status, and every failing check would
# pass silently. Without `--quiet`, output streams live while running; with
# `--quiet`, output is buffered into `.ci-logs/<name>.out` so parallel callers
# can replay each check in order without interleaved lines. Only a non-zero
# exit writes `.ci-logs/<name>.log`, so `failure-summary.ts` never lists a
# passing check under "## Failing command".
set -euo pipefail

quiet=false
if [ "${1:-}" = "--quiet" ]; then
  quiet=true
  shift
fi

if [ "$#" -lt 2 ]; then
  echo "usage: log-run.sh [--quiet] <name> <command> [args...]" >&2
  exit 2
fi

name=$1
shift

mkdir -p .ci-logs
out_file=".ci-logs/${name}.out"
log_file=".ci-logs/${name}.log"
rm -f "$out_file" "$log_file"

set +e
if [ "$quiet" = true ]; then
  "$@" >"$out_file" 2>&1
  status=$?
else
  "$@" 2>&1 | tee "$out_file"
  status=${PIPESTATUS[0]}
fi
set -e

if [ "$status" -ne 0 ]; then
  cp "$out_file" "$log_file"
fi
if [ "$quiet" = false ]; then
  rm -f "$out_file"
fi

exit "$status"
