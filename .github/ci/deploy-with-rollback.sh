#!/usr/bin/env bash
# Capture a rollback target, deploy the tested build, then identify our deployment.
set -euo pipefail
: "${TARGET:?}" "${RELEASE_SHA:?}" "${DEPLOYMENT_URL:?}" "${GITHUB_WORKSPACE:?}" "${RUNNER_TEMP:?}" "${GITHUB_OUTPUT:?}"
case "$TARGET" in
  alpha) worker=xiangqi-forge-alpha; args=(--env alpha) ;;
  beta) worker=xiangqi-forge-beta; args=(--env beta) ;;
  production) worker=xiangqi-forge; args=(--env='') ;;
  *) echo 'Invalid target.' >&2; exit 1 ;;
esac
# Split deployments or unknown formats are not safe automatic rollback targets.
parse_status() {
  jq -er 'select((.id | type == "string" and test("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")) and (.versions | length == 1) and .versions[0].percentage == 100 and (.versions[0].version_id | type == "string" and test("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"))) | [.id, .versions[0].version_id] | @tsv'
}
status() {
  bun run wrangler deployments status --name "$worker" --json | parse_status
}
baseline=''
index_hash=''
if baseline=$(status) && index_hash=$(bun "$GITHUB_WORKSPACE/.github/ci/capture-index.ts") && [ "$(status)" = "$baseline" ]; then
  echo 'Previous Cloudflare deployment and live index recorded.'
else
  baseline=''
  index_hash=''
  echo '::warning::Previous deployment could not be recorded; no automatic rollback request will be available.' >&2
fi

# Capture Wrangler's own version ID; a status read alone could observe someone
# else's concurrent deployment instead of the one made by this command.
bun run wrangler deploy "${args[@]}" --message "$RELEASE_SHA" | tee "$RUNNER_TEMP/wrangler-deploy.log"
version=$(sed -nE 's/^Current Version ID: ([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})[[:space:]]*$/\1/p' "$RUNNER_TEMP/wrangler-deploy.log" | tail -n 1)
current=''
if [[ "$version" =~ ^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$ ]] && current=$(status) && [ "${current#*$'\t'}" = "$version" ] && [ -n "$baseline" ]; then
  previous_version=${baseline#*$'\t'}
  # A Git SHA is useful context when Cloudflare stored it as the version message.
  # The Cloudflare version ID, not this optional annotation, is authoritative.
  previous_sha=$(bun run wrangler versions view "$previous_version" --name "$worker" --json 2>/dev/null | jq -r '.annotations["workers/message"] // "" | if test("^[0-9a-f]{40}$") then . else "" end' || true)
  current_deployment=${current%%$'\t'*}
  previous_deployment=${baseline%%$'\t'*}
  if [ "$current_deployment" != "$previous_deployment" ] && [ "$version" != "$previous_version" ]; then
    {
      echo "previous_version=$previous_version"
      echo "previous_sha=$previous_sha"
      echo "previous_deployment=$previous_deployment"
      echo "previous_index_hash=$index_hash"
      echo "new_version=$version"
      echo "new_deployment=$current_deployment"
    } >> "$GITHUB_OUTPUT"
    exit 0
  fi
fi
echo '::warning::Rollback unavailable: cannot establish the exact previous and new deployments.' >&2
