/**
 * Decides whether a change can affect the pipeline at all — code, tests, workflows, dependencies —
 * replacing the former `paths-ignore` trigger filter.
 *
 * @remarks
 * A workflow filtered out by `paths-ignore` never starts, so its checks are never reported; a
 * required check would then stay `Pending` and block the pull request forever. Deciding inside the
 * workflow instead keeps every check reportable, and a job skipped by its own `if:` is reported as
 * `skipped`, which GitHub counts as a success.
 *
 * @packageDocumentation
 */
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { changedPaths, isZeroSha } from './git-paths';

/**
 * Mirrors the removed `paths-ignore` list: files that cannot affect code, tests or the build.
 * Kept deliberately narrow — anything not listed here runs the rest of the pipeline.
 */
const ignorablePaths: readonly RegExp[] = [
  /^docs\//,
  /\.md$/,
  /^\.vscode\//,
  /^\.gitignore$/,
  /\.code-workspace$/,
];

/** Whether a single changed path cannot affect code, tests or the build. */
export function isPipelineIgnorablePath(path: string): boolean {
  if (!path) return false;
  return ignorablePaths.some((pattern) => pattern.test(path));
}

/** Whether at least one changed path can affect code, tests or the build. */
export function changesReachPipeline(paths: readonly string[]): boolean {
  return paths.some((path) => !isPipelineIgnorablePath(path));
}

function main(): void {
  const { PR_BASE_SHA, PUSH_BEFORE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (!GITHUB_OUTPUT) return;

  // The pipeline runs unless an explicit `false` is published: an unknown base or an unreadable
  // diff must never silence the checks.
  let decision = 'true';
  let reason = 'The change could not be classified, so the pipeline runs as usual.';
  const base = isZeroSha(PUSH_BEFORE_SHA) ? PR_BASE_SHA : PUSH_BEFORE_SHA;
  try {
    if (isZeroSha(base)) {
      reason = 'No usable base commit, so the pipeline runs as usual.';
    } else {
      const paths = changedPaths(process.cwd(), base as string);
      if (paths.length === 0) {
        reason = 'No changed file was found, so the pipeline runs as usual.';
      } else if (changesReachPipeline(paths)) {
        reason = `Pipeline required: ${paths.length} changed file(s) reach code, tests or the build.`;
      } else {
        decision = 'false';
        reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration.`;
      }
    }
  } catch {
    // Fail safe: an unreadable diff keeps the checks rather than skipping them.
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `code-changed=${decision}\n`);
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
