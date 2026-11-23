#!/usr/bin/env bash
# Resolve a source run, validate its provenance and download the original CI build.
set -euo pipefail
: "${TARGET:?}" "${SOURCE_RUN_ID:?}" "${SOURCE_ATTEMPT:?}" "${GITHUB_REPOSITORY:?}" "${RUNNER_TEMP:?}" "${GITHUB_OUTPUT:?}"
if [[ ! "$SOURCE_RUN_ID" =~ ^[1-9][0-9]*$ || ! "$SOURCE_ATTEMPT" =~ ^[1-9][0-9]*$ ]]; then
  echo 'Expected a numeric source run ID and attempt.' >&2
  exit 1
fi
alpha_run=$SOURCE_RUN_ID
alpha_attempt=$SOURCE_ATTEMPT
expected_sha=''
expected_digest=''
if [ "$TARGET" = production ]; then
  run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN_ID/attempts/$SOURCE_ATTEMPT")
  if ! jq -e '.path == ".github/workflows/promote.yml" and .event == "workflow_dispatch" and .head_branch == "main" and .status == "completed" and .conclusion == "success"' <<< "$run" >/dev/null; then
    echo 'Select a successful Beta promotion run on main.' >&2
    exit 1
  fi
  jobs=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN_ID/attempts/$SOURCE_ATTEMPT/jobs?per_page=100")
  if ! jq -e '[.[] | .jobs[]] | any(.name == "Verify Beta deployment" and .conclusion == "success")' <<< "$jobs" >/dev/null; then
    echo 'The selected Beta attempt did not verify Beta successfully.' >&2
    exit 1
  fi
  metadata_dir="$RUNNER_TEMP/beta-release"
  gh run download "$SOURCE_RUN_ID" --repo "$GITHUB_REPOSITORY" --name "xiangqi-forge-beta-release-$SOURCE_ATTEMPT" --dir "$metadata_dir"
  metadata="$metadata_dir/release.json"
  if ! jq -e --arg run "$SOURCE_RUN_ID" --arg attempt "$SOURCE_ATTEMPT" '
    .schema == 1 and .target == "beta" and .beta_run_id == $run and .beta_attempt == $attempt and
    (.alpha_run_id | type == "string" and test("^[1-9][0-9]*$")) and
    (.alpha_attempt | type == "string" and test("^[1-9][0-9]*$")) and
    (.sha | type == "string" and test("^[0-9a-f]{40}$")) and
    (.digest | type == "string" and test("^[0-9a-f]{64}$"))
  ' "$metadata" >/dev/null; then
    echo 'Invalid Beta release metadata.' >&2
    exit 1
  fi
  alpha_run=$(jq -r '.alpha_run_id' "$metadata")
  alpha_attempt=$(jq -r '.alpha_attempt' "$metadata")
  expected_sha=$(jq -r '.sha' "$metadata")
  expected_digest=$(jq -r '.digest' "$metadata")
elif [ "$TARGET" != beta ]; then
  echo 'Invalid promotion target.' >&2
  exit 1
fi
run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$alpha_run/attempts/$alpha_attempt")
if ! jq -e '.path == ".github/workflows/ci.yml" and .event == "push" and .head_branch == "main" and .status == "completed" and .conclusion == "success" and (.head_sha | test("^[0-9a-f]{40}$"))' <<< "$run" >/dev/null; then
  echo 'Select a successful CI push to main that verified Alpha.' >&2
  exit 1
fi
jobs=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/runs/$alpha_run/attempts/$alpha_attempt/jobs?per_page=100")
if ! jq -e '[.[] | .jobs[]] | any(.name == "Verify Alpha deployment" and .conclusion == "success")' <<< "$jobs" >/dev/null; then
  echo 'The selected CI attempt did not verify Alpha successfully.' >&2
  exit 1
fi
sha=$(jq -r '.head_sha' <<< "$run")
if [ -n "$expected_sha" ] && [ "$sha" != "$expected_sha" ]; then
  echo 'Beta metadata does not match the CI commit.' >&2
  exit 1
fi
# The build artifact carries no attempt number: a partial re-run of the CI run
# keeps the `build` job from the earlier attempt, so its upload can never match
# a name that embeds the current attempt. The attempt stays recorded next to the
# build, in `alpha_attempt` below and in the Beta receipt.
gh run download "$alpha_run" --repo "$GITHUB_REPOSITORY" --name "xiangqi-forge-dist" --dir "$RUNNER_TEMP/release-dist"
digest=$(bash .github/ci/restore-release.sh "$RUNNER_TEMP/release-dist" "$RUNNER_TEMP/restored-dist")
if [ -n "$expected_digest" ] && [ "$digest" != "$expected_digest" ]; then
  echo 'The CI build differs from the build verified in Beta.' >&2
  exit 1
fi
{
  echo "sha=$sha"
  echo "alpha_run_id=$alpha_run"
  echo "alpha_attempt=$alpha_attempt"
  echo "digest=$digest"
} >> "$GITHUB_OUTPUT"
