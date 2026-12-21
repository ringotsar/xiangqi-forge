/**
 * Decides whether a merge on `main` has to re-run the heavy half of the pipeline — `unit-tests` and
 * the four browser legs — or whether the pull request's own run already proved the same bytes.
 *
 * @remarks
 * A pull request merges only when it is up to date with `main` (`strict_required_status_checks_policy`
 * is on), so the merge commit carries exactly the file tree its branch had. Re-running the heavy jobs
 * there tests the same bytes a second time, for nothing.
 *
 * The guard is deliberately conservative: it asks for the full suite whenever it cannot prove the two
 * trees identical. No associated pull request, a fetch that fails, a history too shallow to diff, a
 * merge that touched the CI machinery producing the verdict (`.github/workflows/ci.yml`,
 * `.github/actions/`, `.github/ci/`, `bun.lock`, `package.json`), or the `FORCE_FULL_SUITE`
 * repository variable all fall back to the full suite.
 *
 * A job skipped by its own `if:` is reported as `skipped`, which GitHub counts as a success, so the
 * verdict travels as a job output (`run-heavy`) rather than as a conclusion.
 *
 * @packageDocumentation
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { changedPaths } from './git-paths';
import { resolveExecutable } from './resolve-executable';

/** Surfaces whose own change invalidates the verdict the guard is about to give. */
const guardedSurface: readonly RegExp[] = [
  /^\.github\/workflows\/ci\.yml$/,
  /^\.github\/actions\//,
  /^\.github\/ci\//,
  /^bun\.lock$/,
  /^package\.json$/,
];

/** Whether a merge touched a file that the guard itself depends on. */
export function touchesGuardedSurface(paths: readonly string[]): boolean {
  return paths.some((path) => guardedSurface.some((pattern) => pattern.test(path)));
}

/** Everything the decision depends on, isolated so it can be tested without a repository. */
export interface GuardInput {
  /** True when the merged tree is byte-identical to the pull request head tree. */
  readonly sameTree: boolean;
  /** Files the merge changed, relative to its first parent. */
  readonly mergeChangedPaths: readonly string[];
  /** `FORCE_FULL_SUITE=true` in the repository variables, for the day the guard is wrong. */
  readonly forceFull: boolean;
}

/** Whether `unit-tests` and the four browser legs must run for this merge. */
export function shouldRunHeavy({ sameTree, mergeChangedPaths, forceFull }: GuardInput): boolean {
  if (forceFull) return true;
  if (!sameTree) return true;
  return touchesGuardedSurface(mergeChangedPaths);
}

function git(args: readonly string[]): string {
  return execFileSync(resolveExecutable('git'), [...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 32 * 1024 * 1024,
  }).trim();
}

/** The pull request whose merge created `sha`, or null when GitHub knows of none. */
async function associatedPullRequest(
  repository: string,
  sha: string,
  token: string,
): Promise<number | null> {
  const response = await fetch(`https://api.github.com/repos/${repository}/commits/${sha}/pulls`, {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28',
    },
  });
  if (!response.ok) return null;
  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) return null;
  for (const entry of payload) {
    if (typeof entry !== 'object' || entry === null) continue;
    const candidate = (entry as { number?: unknown }).number;
    if (typeof candidate === 'number') return candidate;
  }
  return null;
}

function emit(runHeavy: boolean, reason: string): void {
  const output = process.env.GITHUB_OUTPUT;
  if (output) appendFileSync(output, `run-heavy=${String(runHeavy)}\n`);
  console.log(`run-heavy=${String(runHeavy)} — ${reason}`);
}

async function main(): Promise<void> {
  const event = process.env.GITHUB_EVENT_NAME ?? '';
  const ref = process.env.GITHUB_REF ?? '';
  const sha = process.env.GITHUB_SHA ?? '';
  const repository = process.env.GITHUB_REPOSITORY ?? '';
  const token = process.env.GITHUB_TOKEN ?? '';
  const forceFull = (process.env.FORCE_FULL_SUITE ?? '').toLowerCase() === 'true';

  if (event !== 'push' || ref !== 'refs/heads/main') {
    emit(true, 'only a push on main can be exempted');
    return;
  }
  if (!repository || !sha) {
    emit(true, 'repository or commit missing from the environment');
    return;
  }

  let base: string;
  let mergePaths: string[];
  try {
    const parents = git(['rev-list', '--parents', '-n', '1', 'HEAD']).split(' ');
    const firstParent = parents[1];
    if (!firstParent) {
      emit(true, 'no parent commit: nothing to compare against');
      return;
    }
    base = firstParent;
    mergePaths = changedPaths(process.cwd(), base);
  } catch {
    emit(true, 'history too shallow to diff the merge');
    return;
  }

  let sameTree = false;
  let reason = 'no pull request is associated with this commit';
  if (token) {
    try {
      const pullRequest = await associatedPullRequest(repository, sha, token);
      if (pullRequest !== null) {
        git(['fetch', '--depth=1', '--no-tags', 'origin', `pull/${String(pullRequest)}/head`]);
        const pullRequestTree = git(['rev-parse', 'FETCH_HEAD^{tree}']);
        const mergedTree = git(['rev-parse', 'HEAD^{tree}']);
        sameTree = pullRequestTree === mergedTree;
        reason = sameTree
          ? `merge of #${String(pullRequest)} carries the tree already tested`
          : `merge of #${String(pullRequest)} carries a different tree`;
      }
    } catch {
      sameTree = false;
      reason = 'the pull request head could not be fetched';
    }
  }

  emit(shouldRunHeavy({ sameTree, mergeChangedPaths: mergePaths, forceFull }), reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
