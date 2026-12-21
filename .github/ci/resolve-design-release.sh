#!/usr/bin/env bash
# Resolve a verified design-alpha artifact for promotion to design.xiangqiforge.com.
set -euo pipefail
: "${TARGET:?}" "${GITHUB_REPOSITORY:?}" "${RUNNER_TEMP:?}" "${GITHUB_OUTPUT:?}"

has_verified_design_alpha() {
  local run_id=$1
  local attempt=$2
  local run jobs
  run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/attempts/$attempt")
  if ! jq -e '.path == ".github/workflows/ci.yml" and .event == "push" and .head_branch == "main" and .status == "completed" and .conclusion == "success" and (.head_sha | test("^[0-9a-f]{40}$"))' <<< "$run" >/dev/null; then
    return 1
  fi
  jobs=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/runs/$run_id/attempts/$attempt/jobs?per_page=100")
  jq -e '[.[] | .jobs[]] | any(.name == "Verify Design Alpha deployment" and .conclusion == "success")' <<< "$jobs" >/dev/null
}

check_design_changed() {
  local base_sha=$1
  local head_sha=$2
  local out
  out=$(bun .github/ci/design-scope.ts --check-range "$base_sha" "$head_sha")
  [ "$out" = 'design-changed=true' ]
}

design_run=''
design_attempt=''
design_sha=''

if [ "$TARGET" = design ]; then
  : "${SOURCE_RUN_ID:?}" "${SOURCE_ATTEMPT:?}"
  if [[ ! "$SOURCE_RUN_ID" =~ ^[1-9][0-9]*$ || ! "$SOURCE_ATTEMPT" =~ ^[1-9][0-9]*$ ]]; then
    echo 'Expected a numeric source run ID and attempt.' >&2
    exit 1
  fi
  if ! has_verified_design_alpha "$SOURCE_RUN_ID" "$SOURCE_ATTEMPT"; then
    echo 'Select a successful CI push to main that verified Design Alpha.' >&2
    exit 1
  fi
  run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN_ID/attempts/$SOURCE_ATTEMPT")
  design_run=$SOURCE_RUN_ID
  design_attempt=$SOURCE_ATTEMPT
  design_sha=$(jq -r '.head_sha' <<< "$run")
elif [ "$TARGET" = production ]; then
  : "${RELEASE_SHA:?}" "${ALPHA_RUN_ID:?}" "${ALPHA_ATTEMPT:?}"
  if [[ ! "$RELEASE_SHA" =~ ^[0-9a-f]{40}$ || ! "$ALPHA_RUN_ID" =~ ^[1-9][0-9]*$ || ! "$ALPHA_ATTEMPT" =~ ^[1-9][0-9]*$ ]]; then
    echo 'Invalid production release SHA or Alpha run metadata.' >&2
    exit 1
  fi

  deployments=$(gh api "repos/$GITHUB_REPOSITORY/deployments?environment=design&per_page=1")
  last_id=$(jq -r '.[0].id // ""' <<< "$deployments")
  last_sha=$(jq -r '.[0].sha // ""' <<< "$deployments")
  if [ -n "$last_id" ] && [[ "$last_sha" =~ ^[0-9a-f]{40}$ ]]; then
    statuses=$(gh api "repos/$GITHUB_REPOSITORY/deployments/$last_id/statuses?per_page=1")
    last_state=$(jq -r '.[0].state // ""' <<< "$statuses")
    if [ "$last_state" = success ]; then
      if [ "$last_sha" = "$RELEASE_SHA" ] || ! check_design_changed "$last_sha" "$RELEASE_SHA"; then
        echo 'should_deploy=false' >> "$GITHUB_OUTPUT"
        exit 0
      fi
    fi
  fi

  if has_verified_design_alpha "$ALPHA_RUN_ID" "$ALPHA_ATTEMPT"; then
    design_run=$ALPHA_RUN_ID
    design_attempt=$ALPHA_ATTEMPT
    design_sha=$RELEASE_SHA
  else
    alpha_deployments=$(gh api "repos/$GITHUB_REPOSITORY/deployments?environment=design-alpha&per_page=10")
    while IFS=$'\t' read -r dep_id candidate_sha; do
      [ -z "$dep_id" ] && continue
      [[ "$candidate_sha" =~ ^[0-9a-f]{40}$ ]] || continue
      if ! git merge-base --is-ancestor "$candidate_sha" "$RELEASE_SHA" 2>/dev/null; then
        continue
      fi
      statuses=$(gh api "repos/$GITHUB_REPOSITORY/deployments/$dep_id/statuses?per_page=1")
      dep_state=$(jq -r '.[0].state // ""' <<< "$statuses")
      [ "$dep_state" = success ] || continue
      if [ "$candidate_sha" != "$RELEASE_SHA" ] && check_design_changed "$candidate_sha" "$RELEASE_SHA"; then
        continue
      fi
      runs=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=$candidate_sha&sort=created&direction=desc&per_page=1")
      cand_run=$(jq -r '.workflow_runs[0].id // ""' <<< "$runs")
      cand_attempt=$(jq -r '.workflow_runs[0].run_attempt // 1' <<< "$runs")
      [ -n "$cand_run" ] || continue
      if has_verified_design_alpha "$cand_run" "$cand_attempt"; then
        design_run=$cand_run
        design_attempt=$cand_attempt
        design_sha=$candidate_sha
        break
      fi
    done < <(jq -r '.[] | [.id, .sha] | @tsv' <<< "$alpha_deployments")
  fi

  if [ -z "$design_run" ]; then
    echo "No verified Design Alpha build covers $RELEASE_SHA; refusing to rebuild an untested charter." >&2
    exit 1
  fi
else
  echo 'Invalid design promotion target.' >&2
  exit 1
fi

gh run download "$design_run" --repo "$GITHUB_REPOSITORY" --name "xiangqi-forge-design-dist" --dir "$RUNNER_TEMP/release-design-dist"
digest=$(bash .github/ci/restore-release.sh "$RUNNER_TEMP/release-design-dist" "$RUNNER_TEMP/restored-design-dist" design-dist design-dist.sha256)
{
  echo 'should_deploy=true'
  echo "sha=$design_sha"
  echo "design_run_id=$design_run"
  echo "design_attempt=$design_attempt"
  echo "digest=$digest"
} >> "$GITHUB_OUTPUT"
