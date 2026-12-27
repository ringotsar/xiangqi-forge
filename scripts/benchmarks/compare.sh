#!/usr/bin/env bash
# Before/after performance comparison: baseline git ref vs current tree.
#
# Builds both trees, compares eager/lazy bundle payloads (bundle-compare.py),
# then runs the happy-dom render micro-benchmarks (render-bench.test.tsx) on
# both. The baseline is built in a temporary git worktree (always removed on
# exit); the current tree's dist/ is rebuilt in place.
#
# Usage:
#   scripts/benchmarks/compare.sh [baseline-ref]   # default: main
#
# Examples:
#   scripts/benchmarks/compare.sh            # current tree vs main
#   scripts/benchmarks/compare.sh 41ee077b   # current tree vs a pinned commit
#
# Reading the output: payload rows are exact bytes (raw + gzip-9); BENCH rows
# are medians in ms from happy-dom (relative comparisons only — see the
# header of render-bench.test.tsx). On a noisy machine, run twice and compare
# medians. See README.md in this folder for details.
set -euo pipefail

BASE_REF="${1:-main}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

command -v python3 >/dev/null || {
  echo "python3 is required (scripts/benchmarks/bundle-compare.py)" >&2
  exit 1
}

command -v bun >/dev/null || {
  echo "bun is required to build and run render benchmarks" >&2
  exit 1
}

# Resolved before `git worktree add` so an unknown ref fails with a readable
# message instead of git's argument error.
if ! BASE_SHA="$(git -C "$ROOT" rev-parse --verify "${BASE_REF}^{commit}" 2>/dev/null)"; then
  echo "not a git ref: $BASE_REF" >&2
  exit 1
fi

WT_PARENT="$(mktemp -d)"
WT="$WT_PARENT/tree"

cleanup() {
  git -C "$ROOT" worktree remove --force "$WT" >/dev/null 2>&1 || true
  rm -rf "$WT_PARENT"
}
trap cleanup EXIT

build_tree() {
  local dir="$1"
  local log
  log="$(mktemp "$WT_PARENT/log.XXXXXX")"
  # Frozen lockfile: this builds the *working tree*, and a dependency resolution
  # drift would both dirty `bun.lock` and make the two builds incomparable.
  if ! (cd "$dir" && bun install --ignore-scripts --frozen-lockfile --prefer-offline >"$log" 2>&1 && bunx vite build >>"$log" 2>&1); then
    echo "build failed in $dir:" >&2
    tail -30 "$log" >&2
    rm -f "$log"
    return 1
  fi
  tail -2 "$log"
  rm -f "$log"
}

run_bench() {
  local dir="$1"
  local label="$2"
  local log
  log="$(mktemp "$WT_PARENT/log.XXXXXX")"
  echo "--- render bench ($label) ---"
  if ! (cd "$dir" && bun test --isolate=global --environment=happy-dom \
        --preload ./src/tests/setup.ts \
        scripts/benchmarks/render-bench.test.tsx >"$log" 2>&1); then
    echo "render bench failed in $dir:" >&2
    tail -30 "$log" >&2
    rm -f "$log"
    return 1
  fi
  grep -E '^BENCH' "$log" || true
  rm -f "$log"
}

echo "=== baseline: $BASE_REF ($BASE_SHA, worktree $WT) ==="
git -C "$ROOT" worktree add --detach "$WT" "$BASE_SHA" >/dev/null
build_tree "$WT"

echo "=== current tree ==="
build_tree "$ROOT"

echo "=== bundle payload (baseline vs current) ==="
python3 "$ROOT/scripts/benchmarks/bundle-compare.py" "$WT/dist" "$ROOT/dist"

mkdir -p "$WT/scripts/benchmarks"
cp "$ROOT/scripts/benchmarks/render-bench.test.tsx" "$WT/scripts/benchmarks/"
run_bench "$WT" "baseline $BASE_REF"
run_bench "$ROOT" "current"

echo "=== done (worktree removed) ==="
