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
import { isDesignOnlyPath } from './design-scope';
import { changedPaths, isZeroSha } from './git-paths';

/**
 * Mirrors the removed `paths-ignore` list: files that cannot affect code, tests or the build.
 * Kept deliberately narrow — anything not listed here runs the rest of the pipeline.
 */
const ignorablePaths: readonly RegExp[] = [
  /^docs\//,
  /\.md$/,
  /^assets-src\//,
  /^LICENSE$/,
  /^\.vscode\//,
  /^\.agents\//,
  /^\.opencode\//,
  /^\.gitignore$/,
  /^\.gitattributes$/,
  /^\.editorconfig$/,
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

/** Whether at least one changed path can affect the main application build or Alpha deployment. */
export function changesReachApp(paths: readonly string[]): boolean {
  return paths.some((path) => !isPipelineIgnorablePath(path) && !isDesignOnlyPath(path));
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
  const deploymentsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/deployments?environment=alpha&per_page=1`,
    { headers },
  );
  if (!deploymentsResponse.ok) {
    throw new Error(`Could not list Alpha deployments: HTTP ${deploymentsResponse.status}.`);
  }

  const deploymentsPayload: unknown = await deploymentsResponse.json();
  if (!Array.isArray(deploymentsPayload)) {
    throw new Error('GitHub returned an invalid Alpha deployment list.');
  }

  const deployment = asRecord(deploymentsPayload[0]);
  if (!deployment) return null;
  if (typeof deployment.id !== 'number' || typeof deployment.sha !== 'string') {
    throw new Error('GitHub returned an invalid latest Alpha deployment.');
  }

  const statusResponse = await fetcher(
    `https://api.github.com/repos/${repository}/deployments/${String(deployment.id)}/statuses?per_page=1`,
    { headers },
  );
  if (!statusResponse.ok) {
    throw new Error(
      `Could not read the latest Alpha deployment status: HTTP ${statusResponse.status}.`,
    );
  }

  const statusesPayload: unknown = await statusResponse.json();
  if (!Array.isArray(statusesPayload)) {
    throw new Error('GitHub returned an invalid Alpha deployment status list.');
  }
  const latestStatus = asRecord(statusesPayload[0]);
  if (latestStatus?.state !== 'success') return null;

  const runsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=${deployment.sha}&sort=created&direction=desc&per_page=1`,
    { headers },
  );
  if (!runsResponse.ok) {
    throw new Error(
      `Could not find the CI run for the latest Alpha deployment: HTTP ${runsResponse.status}.`,
    );
  }
  const runsPayload = asRecord(await runsResponse.json());
  if (!runsPayload || !Array.isArray(runsPayload.workflow_runs)) {
    throw new Error('GitHub returned an invalid CI run list for the latest Alpha deployment.');
  }

  const run = asRecord(runsPayload.workflow_runs[0]);
  if (
    !run ||
    typeof run.id !== 'number' ||
    run.head_sha !== deployment.sha ||
    run.head_branch !== 'main' ||
    run.event !== 'push' ||
    run.status !== 'completed' ||
    run.conclusion !== 'success'
  ) {
    return null;
  }

  const jobsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/actions/runs/${String(run.id)}/jobs?per_page=100`,
    { headers },
  );
  if (!jobsResponse.ok) {
    throw new Error(`Could not list jobs for the latest Alpha run: HTTP ${jobsResponse.status}.`);
  }
  const jobsPayload = asRecord(await jobsResponse.json());
  if (!jobsPayload || !Array.isArray(jobsPayload.jobs)) {
    throw new Error('GitHub returned an invalid job list for the latest Alpha run.');
  }

  const successfulJobs = new Set(
    jobsPayload.jobs.flatMap((jobValue) => {
      const job = asRecord(jobValue);
      return job?.conclusion === 'success' && typeof job.name === 'string' ? [job.name] : [];
    }),
  );
  return successfulJobs.has('Deploy Alpha') && successfulJobs.has('Verify Alpha deployment')
    ? deployment.sha
    : null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Classifies the current change and writes the workflow outputs.
 *
 * @remarks
 * A documentation-only push to `main` is compared with the latest Alpha environment deployment
 * record and its latest status, as well as the latest CI run for that exact SHA. The lookup is
 * bounded independently of repository history and requires both deployment and verification jobs
 * to have succeeded.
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
  let appDecision = 'true';
  let appCatchup = 'false';
  let reason: string;
  // Symmetrically, the documentation guards run unless the diff positively proves it touched no
  // documentation: the same uncertainty must not silence them either.
  let docsChanged = 'true';
  const mainPush = GITHUB_EVENT_NAME === 'push' && GITHUB_REF === 'refs/heads/main';
  // On `pull_request` events (`synchronize` in particular), GitHub populates `github.event.before`
  // with the previous commit on the PR branch. Using `PUSH_BEFORE_SHA` there would diff only the
  // latest commit and let a trailing docs commit skip the pipeline for earlier code commits.
  const base =
    GITHUB_EVENT_NAME === 'pull_request'
      ? PR_BASE_SHA
      : GITHUB_EVENT_NAME === 'push'
        ? PUSH_BEFORE_SHA
        : isZeroSha(PUSH_BEFORE_SHA)
          ? PR_BASE_SHA
          : PUSH_BEFORE_SHA;
  try {
    if (!base || isZeroSha(base)) {
      reason = 'No usable base commit, so the pipeline runs as usual.';
    } else {
      const paths = changedPaths(cwd, base);
      if (paths.length === 0) {
        reason = 'No changed file was found, so the pipeline runs as usual.';
      } else {
        docsChanged = changesTouchDocumentation(paths) ? 'true' : 'false';
        const reachesPipeline = changesReachPipeline(paths);
        const reachesApp = changesReachApp(paths);
        if (reachesApp) {
          reason = `Pipeline required: ${paths.length} changed file(s) reach the application build or tests.`;
        } else if (reachesPipeline) {
          if (mainPush) {
            if (!GITHUB_REPOSITORY || !GITHUB_TOKEN) {
              appCatchup = 'true';
              reason =
                'Cannot find the last verified Alpha deployment; the app pipeline runs safely.';
            } else {
              const deployedSha = await latestVerifiedAlphaSha(
                GITHUB_REPOSITORY,
                GITHUB_TOKEN,
                fetcher,
              );
              if (!deployedSha) {
                appCatchup = 'true';
                reason = 'No verified Alpha deployment was found; the app pipeline runs safely.';
              } else if (changesReachApp(changedPaths(cwd, deployedSha))) {
                appCatchup = 'true';
                reason =
                  'App-relevant changes remain since the last verified Alpha deployment; the app build and deployment run.';
              } else {
                appDecision = 'false';
                reason = `App build skipped: ${paths.length} changed file(s) affect only the design system, and no app change remains since the last verified Alpha deployment.`;
              }
            }
          } else {
            appDecision = 'false';
            reason = `App build skipped: ${paths.length} changed file(s) affect only the design system.`;
          }
        } else if (mainPush) {
          if (!GITHUB_REPOSITORY || !GITHUB_TOKEN) {
            appCatchup = 'true';
            reason = 'Cannot find the last verified Alpha deployment; the pipeline runs safely.';
          } else {
            const deployedSha = await latestVerifiedAlphaSha(
              GITHUB_REPOSITORY,
              GITHUB_TOKEN,
              fetcher,
            );
            if (!deployedSha) {
              appCatchup = 'true';
              reason = 'No verified Alpha deployment was found; the pipeline runs safely.';
            } else {
              const sinceDeployment = changedPaths(cwd, deployedSha);
              // Ask whether the *application* still owes a deployment, not whether anything
              // at all changed since Alpha: a design-only (`apps/design-system/`) commit
              // reaches the pipeline but never deploys Alpha (`app-changed=false`), so it
              // would otherwise keep `code-changed=true` — and relaunch checks + unit tests
              // — on every later documentation-only push until the next app deployment.
              // A pending design catch-up is handled separately by `design-scope.ts`
              // (`design-changed`), and the workflow keeps the static checks and unit
              // tests alive for it.
              if (changesReachApp(sinceDeployment)) {
                appCatchup = 'true';
                reason =
                  'App-relevant changes remain since the last verified Alpha deployment; the build and deployment run.';
              } else {
                decision = 'false';
                appDecision = 'false';
                reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration, and no app-relevant change remains since the last verified Alpha deployment.`;
              }
            }
          }
        } else {
          decision = 'false';
          appDecision = 'false';
          reason = `Pipeline skipped: all ${paths.length} changed file(s) are documentation or editor configuration.`;
        }
      }
    }
  } catch (error) {
    // Fail safe: an unreadable diff or GitHub API error keeps the checks and build.
    if (mainPush) appCatchup = 'true';
    reason = `Could not establish the change scope (${errorMessage(error)}); the pipeline runs safely.`;
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(
    GITHUB_OUTPUT,
    `code-changed=${decision}\ndocs-changed=${docsChanged}\napp-changed=${appDecision}\napp-catchup=${appCatchup}\n`,
  );
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void runCodeScope(process.env, process.cwd());
}
