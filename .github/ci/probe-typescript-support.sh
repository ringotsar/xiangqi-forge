#!/usr/bin/env bash
# Answers one question: does the published typescript-eslint accept TypeScript 7 yet?
#
# The answer comes from npm rather than from reading a semver range: a peer range has to be
# interpreted, and a wrong interpretation would delay the upgrade by a whole month without anyone
# noticing. `npm install` simply refuses what it cannot satisfy.
#
# Writes `supported=true|false` to $GITHUB_OUTPUT.
set -euo pipefail

workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT

cd "$workdir"
npm init -y >/dev/null 2>&1

if npm install --no-audit --no-fund --no-save --ignore-scripts \
  --package-lock=false typescript@7 typescript-eslint@latest >/dev/null 2>&1; then
  printf 'supported=true\n' >>"${GITHUB_OUTPUT:?GITHUB_OUTPUT is required}"
  echo 'typescript-eslint accepts TypeScript 7.'
else
  printf 'supported=false\n' >>"${GITHUB_OUTPUT:?GITHUB_OUTPUT is required}"
  echo 'typescript-eslint still refuses TypeScript 7.'
fi
