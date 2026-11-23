#!/usr/bin/env bash
# Fail closed if a human did not approve this particular request.
set -euo pipefail
: "${TARGET:?}" "${PREVIOUS_VERSION:?}" "${NEW_VERSION:?}" "${NEW_DEPLOYMENT:?}" "${PREVIOUS_INDEX_HASH:?}" "${APPROVAL_COUNT:?}" "${PREPARE_ATTEMPT:?}" "${GITHUB_RUN_ATTEMPT:?}" "${GITHUB_REPOSITORY:?}" "${GITHUB_RUN_ID:?}" "${DEPLOYMENT_URL:?}"
case "$TARGET" in
  alpha) worker=xiangqi-forge-alpha ;;
  beta) worker=xiangqi-forge-beta ;;
  production) worker=xiangqi-forge ;;
  *) exit 1 ;;
esac
[[ "$APPROVAL_COUNT" =~ ^[0-9]+$ && "$PREPARE_ATTEMPT" = "$GITHUB_RUN_ATTEMPT" ]] || { echo 'Stale approval request; rerun all jobs.' >&2; exit 1; }
for value in "$PREVIOUS_VERSION" "$NEW_VERSION" "$NEW_DEPLOYMENT"; do
  [[ "$value" =~ ^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$ ]] || exit 1
done
[[ "$PREVIOUS_INDEX_HASH" =~ ^[0-9a-f]{64}$ ]] || exit 1
reviews=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/approvals")
count=$(jq -er --arg env "$TARGET-rollback" '[.[] | select(.state == "approved" and .user.type == "User" and any(.environments[]; .name == $env))] | length' <<< "$reviews")
if (( count <= APPROVAL_COUNT )); then
  echo 'No new human approval for this rollback. Configure required reviewers; no rollback was performed.' >&2
  exit 1
fi
: "${CLOUDFLARE_ACCOUNT_ID:?Configure CLOUDFLARE_ACCOUNT_ID in the rollback environment}"
: "${CLOUDFLARE_API_TOKEN:?Configure CLOUDFLARE_API_TOKEN in the rollback environment}"
status=$(bun run wrangler deployments status --name "$worker" --json)
if ! jq -e --arg deployment "$NEW_DEPLOYMENT" --arg version "$NEW_VERSION" '.id == $deployment and (.versions | length == 1) and .versions[0].version_id == $version and .versions[0].percentage == 100' <<< "$status" >/dev/null; then
  echo 'The live deployment changed since verification failed; rollback refused.' >&2
  exit 1
fi
bun run wrangler rollback "$PREVIOUS_VERSION" --name "$worker" --yes --message "Approved rollback of GitHub run $GITHUB_RUN_ID attempt $GITHUB_RUN_ATTEMPT"
# Check the target deployment as well as the public HTTP page after rollback.
status=$(bun run wrangler deployments status --name "$worker" --json)
if ! jq -e --arg version "$PREVIOUS_VERSION" '(.versions | length == 1) and .versions[0].version_id == $version and .versions[0].percentage == 100' <<< "$status" >/dev/null; then
  echo 'Cloudflare did not confirm the requested rollback version.' >&2
  exit 1
fi
bun scripts/ci/verify-deployment.ts --url "$DEPLOYMENT_URL" --index-sha256 "$PREVIOUS_INDEX_HASH"
