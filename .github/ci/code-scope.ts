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

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

async function latestVerifiedAlphaSha(
  repository: string,
  token: string,
  fetcher: typeof fetch,
): Promise<string | null> {
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'user-agent': 'xiangqi-forge-ci-scope',
    'x-github-api-version': '2022-11-28',
  };
  const runsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&status=completed&sort=created&direction=desc&per_page=100`,
    { headers },
  );
  if (!runsResponse.ok) {
    throw new Error(`Could not list completed CI runs: HTTP ${runsResponse.status}.`);
  }

  const runsPayload = asRecord(await runsResponse.json());
  if (!runsPayload || !Array.isArray(runsPayload.workflow_runs)) {
    throw new Error('GitHub returned an invalid CI run list.');
  }

  for (const value of runsPayload.workflow_runs) {
    const run = asRecord(value);
    if (
      !run ||
      typeof run.id !== 'number' ||
      typeof run.head_sha !== 'string' ||
      run.head_branch !== 'main' ||
      run.event !== 'push'
    ) {
      continue;
    }

    const jobsResponse = await fetcher(
      `https://api.github.com/repos/${repository}/actions/runs/${String(run.id)}/jobs?per_page=100`,
      { headers },
    );
    if (!jobsResponse.ok) {
      throw new Error(
        `Could not list jobs for CI run ${String(run.id)}: HTTP ${jobsResponse.status}.`,
      );
    }

    const jobsPayload = asRecord(await jobsResponse.json());
    if (!jobsPayload || !Array.isArray(jobsPayload.jobs)) {
      throw new Error(`GitHub returned an invalid job list for CI run ${String(run.id)}.`);
    }
    if (
      jobsPayload.jobs.some((jobValue) => {
        const job = asRecord(jobValue);
        return job?.name === 'Verify Alpha deployment' && job.conclusion === 'success';
      })
    ) {
      return run.head_sha;
    }
  }

  return null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Classifies the current change and writes the workflow outputs.
 *
 * @remarks
 * A documentation-only push to `main` is compared with the latest successfully verified Alpha
 * deployment as well as its immediate parent. This prevents a documentation push from replacing a
 * pending code push and leaving Alpha on older code.
 */
export async function runCodeScope(
  env: NodeJS.ProcessEnv,
  cwd: string,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const {
    PR_BASE_SHA,
    PUSH_BEFORE_SHA,
    GITHUB_OUTPUT,
    GITHUB_STEP_SUMMARY,
    GITHUB_EVENT_NAME,
    GITHUB_REF,
    GITHUB_REPOSITORY,
    GITHUB_TOKEN,
  } = env;
  if (!GITHUB_OUTPUT) return;

  // The pipeline runs unless an explicit `false` is published: an unknown base or an unreadable
  // diff must never silence the checks.
  let decision = 'true';
  let reason: string;
  // Symmetrically, the documentation guards run unless the diff positively proves it touched no
  // documentation: the same uncertainty must not silence them either.
  let docsChanged = 'true';
  const mainPush = GITHUB_EVENT_NAME === 'push' && GITHUB_REF === 'refs/heads/main';
  const base = isZeroSha(PUSH_BEFORE_SHA) ? PR_BASE_SHA : PUSH_BEFORE_SHA;
  try {
    if (!base || isZeroSha(base)) {
      reason = 'No usable base commit, so the pipeline runs as usual.';
    } else {
      const paths = changedPaths(cwd, base);
      if (paths.length === 0) {
        reason = 'No changed file was found, so the pipeline runs as usual.';
      } else {
        docsChanged = changesTouchDocumentation(paths) ? 'true' : 'false';
        if (changesReachPipeline(paths)) {
          reason = `Pipeline required: ${paths.length} changed file(s) reach code, tests or the build.`;
        } else if (mainPush) {
          if (!GITHUB_REPOSITORY || !GITHUB_TOKEN) {
            reason = 'Cannot find the last verified Alpha deployment; the pipeline runs safely.';
          } else {
            const deployedSha = await latestVerifiedAlphaSha(
              GITHUB_REPOSITORY,
              GITHUB_TOKEN,
              fetcher,
            );
            if (!deployedSha) {
              reason = 'No verified Alpha deployment was found; the pipeline runs safely.';
            } else {
              const sinceDeployment = changedPaths(cwd, deployedSha);
              if (changesReachPipeline(sinceDeployment)) {
                reason =
                  'Code-relevant changes remain since the last verified Alpha deployment; the build and deployment run.';
              } else {
                decision = 'false';
                reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration, and no code-relevant change remains since the last verified Alpha deployment.`;
              }
            }
          }
        } else {
          decision = 'false';
          reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration.`;
        }
      }
    }
  } catch (error) {
    // Fail safe: an unreadable diff or GitHub API error keeps the checks and build.
    reason = `Could not establish the change scope (${errorMessage(error)}); the pipeline runs safely.`;
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `code-changed=${decision}\ndocs-changed=${docsChanged}\n`);
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void runCodeScope(process.env, process.cwd());
}
