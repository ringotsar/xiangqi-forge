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
 * The list below is not "files we do not care about": a change to `docs/` or to a `.md` file is
 * inert **only as long as no check reads documentation**. Exactly one such check exists today —
 * `src/tests/docs-integrity.test.ts`, which verifies badge versions, theme catalogues, `localStorage`
 * keys, relative links and the documentation index. A pull request that edits a Markdown file and
 * breaks a rule of that suite would therefore be classified as inert and go green without the test
 * ever running. Making a documentation change reach the pipeline is the caller's job: the workflow
 * asks {@link changesReachPipeline} twice, once for the whole change and once for the documentation
 * part, and gives the documentation-only case its own narrow command so the guards stay covered.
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

/** Whether a single changed path cannot affect code, tests, the build — or the documentation guards. */
export function isPipelineIgnorablePath(path: string): boolean {
  if (!path) return false;
  return ignorablePaths.some((pattern) => pattern.test(path));
}

/** Whether at least one changed path can affect code, tests, the build or the documentation guards. */
export function changesReachPipeline(paths: readonly string[]): boolean {
  return paths.some((path) => !isPipelineIgnorablePath(path));
}

/**
 * Whether at least one changed path is documentation the integrity suite reads.
 *
 * @remarks
 * Narrower than {@link changesReachPipeline} and used for the opposite question: it answers "does
 * this change require the documentation suite to run, even though nothing else does?". A change to
 * code alone leaves it false — `bun run test` covers the suite anyway when the full pipeline runs.
 */
export function changesTouchDocumentation(paths: readonly string[]): boolean {
  return paths.some((path) => /^docs\//.test(path) || /\.md$/.test(path));
}

function main(): void {
  const { PR_BASE_SHA, PUSH_BEFORE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (!GITHUB_OUTPUT) return;

  // The pipeline runs unless an explicit `false` is published: an unknown base or an unreadable
  // diff must never silence the checks.
  let decision = 'true';
  let reason = 'The change could not be classified, so the pipeline runs as usual.';
  // Symmetrically, the documentation guards run unless the diff positively proves it touched no
  // documentation: the same uncertainty must not silence them either.
  let docsChanged = 'true';
  const base = isZeroSha(PUSH_BEFORE_SHA) ? PR_BASE_SHA : PUSH_BEFORE_SHA;
  try {
    if (isZeroSha(base)) {
      reason = 'No usable base commit, so the pipeline runs as usual.';
    } else {
      const paths = changedPaths(process.cwd(), base as string);
      if (paths.length === 0) {
        reason = 'No changed file was found, so the pipeline runs as usual.';
      } else {
        docsChanged = changesTouchDocumentation(paths) ? 'true' : 'false';
        if (changesReachPipeline(paths)) {
          reason = `Pipeline required: ${paths.length} changed file(s) reach code, tests or the build.`;
        } else {
          decision = 'false';
          reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration.`;
        }
      }
    }
  } catch {
    // Fail safe: an unreadable diff keeps the checks rather than skipping them.
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `code-changed=${decision}\ndocs-changed=${docsChanged}\n`);
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
