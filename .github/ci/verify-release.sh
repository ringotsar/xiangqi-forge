#!/usr/bin/env bash
# Fetch and compare the exact artifact deployed by the promotion job.
set -euo pipefail
: "${ALPHA_RUN_ID:?}" "${ALPHA_ATTEMPT:?}" "${EXPECTED_DIGEST:?}" "${DEPLOYMENT_URL:?}" "${GITHUB_REPOSITORY:?}" "${RUNNER_TEMP:?}"
# The build artifact is named without an attempt number, so a partial re-run of
# the CI run still finds the build published by the attempt it kept. The digest
# below, not the name, is what proves the bytes are the deployed ones.
gh run download "$ALPHA_RUN_ID" --repo "$GITHUB_REPOSITORY" --name "xiangqi-forge-dist" --dir "$RUNNER_TEMP/release-dist"
digest=$(bash .github/ci/restore-release.sh "$RUNNER_TEMP/release-dist" "$RUNNER_TEMP/restored-dist")
if [ "$digest" != "$EXPECTED_DIGEST" ]; then
  echo 'The build to verify differs from the deployed build.' >&2
  exit 1
fi
bun scripts/ci/verify-deployment.ts --url "$DEPLOYMENT_URL" --dist "$RUNNER_TEMP/restored-dist"
