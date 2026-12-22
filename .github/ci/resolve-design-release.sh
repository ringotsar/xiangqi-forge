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
  # Fail loudly instead of guessing: this helper runs inside `if` conditions, where Bash
  # suspends `set -e`, so a failing `bun` (missing commit, broken diff) would otherwise
  # look exactly like "the charter did not change" and silently skip a production deploy
  # (or promote a stale Design Alpha build as if it covered the release).
  if ! out=$(bun .github/ci/design-scope.ts --check-range "$base_sha" "$head_sha"); then
    echo "design-scope --check-range failed for $base_sha..$head_sha; refusing to guess whether the charter changed." >&2
    exit 1
  fi
  case "$out" in
    'design-changed=true')
      return 0
      ;;
    'design-changed=false')
      return 1
      ;;
    *)
      echo "Unexpected design-scope output '$out' for $base_sha..$head_sha." >&2
      exit 1
      ;;
  esac
}

# Echoes the SHA recorded by the last *verified* Design production promotion, or returns
# non-zero when no trustworthy receipt exists (the caller then deploys rather than
# skipping). The receipt is uploaded by `verify-design-production` in `promote.yml` only
# after the live site passed verification, so `success` here means "verified in
# production" — unlike the GitHub `design` environment deployment, whose `.sha` is the
# `workflow_dispatch` commit (`github.sha` on `main`), not the promoted release SHA.
verify_design_promote_run() {
  local promote_run_id=$1
  local promote_attempt=$2
  local allow_pruned_404=$3
  local promote_run
  local err_file
  local jobs
  err_file="$RUNNER_TEMP/gh-promote-run-err.$$"
  if ! promote_run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$promote_run_id/attempts/$promote_attempt" 2>"$err_file"); then
    if [ "$allow_pruned_404" = true ] && grep -Eq 'HTTP 404|Not Found' "$err_file"; then
      rm -f "$err_file"
      return 0
    fi
    rm -f "$err_file"
    return 1
  fi
  rm -f "$err_file"
  if ! jq -e '.path == ".github/workflows/promote.yml" and .event == "workflow_dispatch" and .head_branch == "main" and .status == "completed" and .conclusion == "success"' <<< "$promote_run" >/dev/null; then
    return 1
  fi
  jobs=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/runs/$promote_run_id/attempts/$promote_attempt/jobs?per_page=100") || return 1
  jq -e '[.[] | .jobs[]] | any(.name == "Verify Design deployment" and .conclusion == "success")' <<< "$jobs" >/dev/null || return 1
}

verified_design_production_sha_from_artifact() {
  local artifacts
  local seen_runs
  local artifact_run_id
  local receipt_dir
  local receipt
  local promote_run_id
  local promote_attempt
  local sha
  artifacts=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/artifacts?name=xiangqi-forge-design-release&per_page=100") || return 1
  # Iterate unexpired receipts newest-first so a newer failed promotion run cannot mask
  # an earlier verified receipt.
  seen_runs=$'\n'
  while IFS= read -r artifact_run_id; do
    [ -n "$artifact_run_id" ] || continue
    [[ "$artifact_run_id" =~ ^[1-9][0-9]*$ ]] || continue
    case "$seen_runs" in
      *$'\n'"$artifact_run_id"$'\n'*) continue ;;
    esac
    seen_runs+="$artifact_run_id"$'\n'
    receipt_dir="$RUNNER_TEMP/design-production-receipt"
    rm -rf "$receipt_dir"
    gh run download "$artifact_run_id" --repo "$GITHUB_REPOSITORY" --name "xiangqi-forge-design-release" --dir "$receipt_dir" >/dev/null || continue
    receipt="$receipt_dir/release.json"
    [ -f "$receipt" ] || continue
    if ! jq -e --arg artifact_run_id "$artifact_run_id" '
      .schema == 1 and .target == "design" and
      (.promote_run_id | type == "string" and test("^[1-9][0-9]*$")) and
      .promote_run_id == $artifact_run_id and
      (.promote_attempt | type == "string" and test("^[1-9][0-9]*$")) and
      (.design_run_id | type == "string" and test("^[1-9][0-9]*$")) and
      (.design_attempt | type == "string" and test("^[1-9][0-9]*$")) and
      (.sha | type == "string" and test("^[0-9a-f]{40}$")) and
      (.digest | type == "string" and test("^[0-9a-f]{64}$"))
    ' "$receipt" >/dev/null; then
      continue
    fi
    promote_run_id=$(jq -r '.promote_run_id' "$receipt") || continue
    promote_attempt=$(jq -r '.promote_attempt' "$receipt") || continue
    sha=$(jq -r '.sha' "$receipt") || continue
    if verify_design_promote_run "$promote_run_id" "$promote_attempt" false; then
      printf '%s\n' "$sha"
      return 0
    fi
  done < <(jq -r '[.[] | .artifacts[] | select(.expired != true)] | sort_by(.created_at) | reverse | .[].workflow_run.id // empty' <<< "$artifacts")
  return 1
}

# Reads the non-expiring annotated tag written by `verify-design-production` so app-only
# production promotions keep skipping unchanged charters beyond the 90-day artifact limit.
verified_design_production_sha_from_tag() {
  local ref_json
  local tag_sha
  local tag_json
  local target_sha
  local receipt
  local promote_run_id
  local promote_attempt
  ref_json=$(gh api "repos/$GITHUB_REPOSITORY/git/ref/tags/design-production-verified" 2>/dev/null) || return 1
  jq -e 'type == "object" and .ref == "refs/tags/design-production-verified" and .object.type == "tag" and (.object.sha | test("^[0-9a-f]{40}$"))' <<< "$ref_json" >/dev/null 2>&1 || return 1
  tag_sha=$(jq -r '.object.sha' <<< "$ref_json") || return 1
  tag_json=$(gh api "repos/$GITHUB_REPOSITORY/git/tags/$tag_sha" 2>/dev/null) || return 1
  jq -e '.object.type == "commit" and (.object.sha | test("^[0-9a-f]{40}$"))' <<< "$tag_json" >/dev/null || return 1
  target_sha=$(jq -r '.object.sha' <<< "$tag_json") || return 1
  receipt=$(jq -er '.message' <<< "$tag_json") || return 1
  if ! jq -e --arg target_sha "$target_sha" '
    .schema == 1 and .target == "design" and
    (.promote_run_id | type == "string" and test("^[1-9][0-9]*$")) and
    (.promote_attempt | type == "string" and test("^[1-9][0-9]*$")) and
    (.design_run_id | type == "string" and test("^[1-9][0-9]*$")) and
    (.design_attempt | type == "string" and test("^[1-9][0-9]*$")) and
    (.sha | type == "string" and test("^[0-9a-f]{40}$")) and
    .sha == $target_sha and
    (.digest | type == "string" and test("^[0-9a-f]{64}$"))
  ' <<< "$receipt" >/dev/null 2>&1; then
    return 1
  fi
  promote_run_id=$(jq -r '.promote_run_id' <<< "$receipt") || return 1
  promote_attempt=$(jq -r '.promote_attempt' <<< "$receipt") || return 1
  verify_design_promote_run "$promote_run_id" "$promote_attempt" true || return 1
  printf '%s\n' "$target_sha"
}

verified_design_production_sha() {
  verified_design_production_sha_from_artifact || verified_design_production_sha_from_tag
}

latest_run_attempt() {
  local run_id=$1
  local latest_run
  latest_run=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run_id")
  jq -r '.run_attempt // 1' <<< "$latest_run"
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
  # Because `xiangqi-forge-design-dist` is uploaded with `overwrite: true`, a newer
  # attempt on the same run may have replaced the artifact before failing verification.
  latest_attempt=$(latest_run_attempt "$SOURCE_RUN_ID")
  if [ "$latest_attempt" != "$SOURCE_ATTEMPT" ]; then
    echo "Run $SOURCE_RUN_ID has a newer attempt ($latest_attempt) that may have overwritten xiangqi-forge-design-dist; promote the latest verified attempt instead." >&2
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

  # Skip only on a verified production receipt (see `verified_design_production_sha`):
  # never on the `design` environment deployment, whose SHA is the dispatch commit.
  # Without a receipt we fall through and deploy — a redundant deploy is safe, a
  # silently skipped one leaves the previous charter online.
  production_sha=''
  if verified_sha=$(verified_design_production_sha); then
    production_sha=$verified_sha
  fi
  if [ -n "$production_sha" ]; then
    # An independent `target=design` promotion can advance `design.xiangqiforge.com`
    # ahead of an older Beta `RELEASE_SHA`; skip when `RELEASE_SHA` is already an
    # ancestor so promoting that Beta never downgrades the live charter.
    if [ "$production_sha" = "$RELEASE_SHA" ] ||
      git merge-base --is-ancestor "$RELEASE_SHA" "$production_sha" 2>/dev/null ||
      ! check_design_changed "$production_sha" "$RELEASE_SHA"; then
      echo 'should_deploy=false' >> "$GITHUB_OUTPUT"
      exit 0
    fi
  fi

  if has_verified_design_alpha "$ALPHA_RUN_ID" "$ALPHA_ATTEMPT"; then
    # Same `overwrite: true` guard as `TARGET=design`: if a later attempt overwrote
    # `xiangqi-forge-design-dist`, only accept it when that latest attempt also verified.
    latest_attempt=$(latest_run_attempt "$ALPHA_RUN_ID")
    if [ "$latest_attempt" = "$ALPHA_ATTEMPT" ]; then
      design_run=$ALPHA_RUN_ID
      design_attempt=$ALPHA_ATTEMPT
      design_sha=$RELEASE_SHA
    elif has_verified_design_alpha "$ALPHA_RUN_ID" "$latest_attempt"; then
      design_run=$ALPHA_RUN_ID
      design_attempt=$latest_attempt
      design_sha=$RELEASE_SHA
    else
      echo "Run $ALPHA_RUN_ID has a newer unverified attempt ($latest_attempt) that may have overwritten xiangqi-forge-design-dist; re-run all jobs or promote a newer Beta." >&2
      exit 1
    fi
  else
    # Paginate so late Beta promotions still reach ancestor Design Alpha deploys past 100 entries.
    alpha_deployments=$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/deployments?environment=design-alpha&per_page=100")
    seen_shas=$'\n'
    while IFS=$'\t' read -r dep_id candidate_sha; do
      [ -z "$dep_id" ] && continue
      [[ "$candidate_sha" =~ ^[0-9a-f]{40}$ ]] || continue
      case "$seen_shas" in
        *$'\n'"$candidate_sha"$'\n'*) continue ;;
      esac
      if ! git merge-base --is-ancestor "$candidate_sha" "$RELEASE_SHA" 2>/dev/null; then
        continue
      fi
      # GitHub prepends `inactive` to older successful deployments when a newer one lands.
      statuses=$(gh api "repos/$GITHUB_REPOSITORY/deployments/$dep_id/statuses?per_page=100")
      if ! jq -e 'any(.[]; .state == "success") and (any(.[]; .state == "failure" or .state == "error") | not)' <<< "$statuses" >/dev/null; then
        continue
      fi
      # Record seen SHAs only after the status check so a newer failed deploy does not mask
      # an earlier successful deployment on the same commit.
      seen_shas+="$candidate_sha"$'\n'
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
    done < <(jq -r '.[][] | [.id, .sha] | @tsv' <<< "$alpha_deployments")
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
