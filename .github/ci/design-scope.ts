/**
 * Decides whether a change can affect the compiled design system app (`apps/design-system/`),
 * its build artifact (`design-dist/`), or its Playwright suite (`e2e/design-system.spec.ts`).
 *
 * @packageDocumentation
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { changedPaths, isZeroSha } from './git-paths';
import { resolveExecutable } from './resolve-executable';

/** A `.d.ts` file describes types only; it ships no runtime behaviour. */
const typeOnlyPath = /\.d\.ts$/;

/**
 * Paths that can change `design-dist/`, the Playwright design harness, or how CI builds and
 * validates the design system app.
 *
 * @remarks
 * Kept in lockstep with the actual import graph of `apps/design-system/src/main.tsx` and the
 * allowlisted brand assets in `apps/design-system/vite.config.ts` via
 * `src/tests/ci-design-scope.test.ts`.
 */
const designSystemPaths: readonly RegExp[] = [
  /^apps\/design-system\//,
  /^packages\/ui\//,
  /^packages\/design\//,
  /^packages\/core\/(?:package\.json|tsconfig\.json|src\/(?:xiangqi-core|engine|i18n|time-control)\/)/,
  /^packages\/core\/src\/utils\/string\.ts$/,
  // §6.5.26 mounts the real app PlayerCompartment: its transitive app imports
  // below are part of the design-system graph (kept in lockstep by the test).
  /^src\/modules\/board-ui\/(?:PlayerCompartment|PieceArtwork|PieceIcon|ChildDrawingArmyPieces|ChildDrawingCourtPieces|ChildDrawingPieceIcon|captured-pieces|child-drawing-palette|piece-icon-props|themes|types)\.tsx?$/,
  /^src\/modules\/i18n\/(?:boot-language|dictionary-loader|i18n-context)\.tsx?$/,
  /^src\/modules\/preferences\/(?:contract|preference-storage|registry|sound-settings|theme-mode)\.ts$/,
  /^public\/fonts\//,
  /^public\/_headers$/,
  /^public\/(?:favicon\.png|apple-touch-icon\.png|images\/logo_circle\.svg|images\/home-backdrop\/xiangqi_forge_fond_(?:clair|sombre)(?:_mobile)?_(?:1920x1080|1080x1920)\.webp)$/,
  /^(?:package\.json|bun\.lock|tsconfig(?:\.node)?\.json|vite\.config\.ts|playwright\.config\.ts|wrangler\.design\.json)$/,
  /^e2e\/design-system\.spec\.ts$/,
  /^\.github\/workflows\/ci\.yml$/,
  /^\.github\/actions\/apt-archive-cache\//,
  /^\.github\/ci\/(?:design-scope|ui-scope|git-paths|comment-only|resolve-executable)\.ts$/,
];

/**
 * Paths that affect only the design system (not the main application bundle or deployment).
 * Shared packages (`packages/ui`, `packages/design`, `packages/core`), brand assets, and shared
 * configs intentionally stay outside this list so both app and design pipelines run for them.
 */
const designOnlyPaths: readonly RegExp[] = [
  /^apps\/design-system\//,
  /^e2e\/design-system\.spec\.ts$/,
  /^wrangler\.design\.json$/,
];

/** Whether a single changed path can affect the design system app or its E2E suite. */
export function isDesignSystemPath(path: string): boolean {
  if (!path) return true;
  if (typeOnlyPath.test(path)) return false;
  return designSystemPaths.some((pattern) => pattern.test(path));
}

/** Whether a single changed path belongs exclusively to the design system. */
export function isDesignOnlyPath(path: string): boolean {
  if (!path) return false;
  return designOnlyPaths.some((pattern) => pattern.test(path));
}

/** Whether at least one changed path can affect the design system app or its E2E suite. */
export function changesAffectDesignSystem(paths: readonly string[]): boolean {
  return paths.some((path) => isDesignSystemPath(path));
}

function changedPathsInRange(cwd: string, base: string, head: string): string[] {
  const output = execFileSync(
    resolveExecutable('git'),
    ['diff', '--name-only', '-z', base, head, '--'],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  return output.split('\0').filter(Boolean);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

async function latestVerifiedDesignAlphaSha(
  repository: string,
  token: string,
  fetcher: typeof fetch,
): Promise<string | null> {
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'user-agent': 'xiangqi-forge-design-scope',
    'x-github-api-version': '2022-11-28',
  };
  const deploymentsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/deployments?environment=design-alpha&per_page=1`,
    { headers },
  );
  if (!deploymentsResponse.ok) {
    throw new Error(`Could not list Design Alpha deployments: HTTP ${deploymentsResponse.status}.`);
  }

  const deploymentsPayload: unknown = await deploymentsResponse.json();
  if (!Array.isArray(deploymentsPayload)) {
    throw new Error('GitHub returned an invalid Design Alpha deployment list.');
  }

  const deployment = asRecord(deploymentsPayload[0]);
  if (!deployment) return null;
  if (typeof deployment.id !== 'number' || typeof deployment.sha !== 'string') {
    throw new Error('GitHub returned an invalid latest Design Alpha deployment.');
  }

  const statusResponse = await fetcher(
    `https://api.github.com/repos/${repository}/deployments/${String(deployment.id)}/statuses?per_page=1`,
    { headers },
  );
  if (!statusResponse.ok) {
    throw new Error(
      `Could not read the latest Design Alpha deployment status: HTTP ${statusResponse.status}.`,
    );
  }

  const statusesPayload: unknown = await statusResponse.json();
  if (!Array.isArray(statusesPayload)) {
    throw new Error('GitHub returned an invalid Design Alpha deployment status list.');
  }
  const latestStatus = asRecord(statusesPayload[0]);
  if (latestStatus?.state !== 'success') return null;

  const runsResponse = await fetcher(
    `https://api.github.com/repos/${repository}/actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=${deployment.sha}&sort=created&direction=desc&per_page=1`,
    { headers },
  );
  if (!runsResponse.ok) {
    throw new Error(
      `Could not find the CI run for the latest Design Alpha deployment: HTTP ${runsResponse.status}.`,
    );
  }
  const runsPayload = asRecord(await runsResponse.json());
  if (!runsPayload || !Array.isArray(runsPayload.workflow_runs)) {
    throw new Error(
      'GitHub returned an invalid CI run list for the latest Design Alpha deployment.',
    );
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
    throw new Error(
      `Could not list jobs for the latest Design Alpha run: HTTP ${jobsResponse.status}.`,
    );
  }
  const jobsPayload = asRecord(await jobsResponse.json());
  if (!jobsPayload || !Array.isArray(jobsPayload.jobs)) {
    throw new Error('GitHub returned an invalid job list for the latest Design Alpha run.');
  }

  const successfulJobs = new Set(
    jobsPayload.jobs.flatMap((jobValue) => {
      const job = asRecord(jobValue);
      return job?.conclusion === 'success' && typeof job.name === 'string' ? [job.name] : [];
    }),
  );
  return successfulJobs.has('Deploy Design Alpha') &&
    successfulJobs.has('Verify Design Alpha deployment')
    ? deployment.sha
    : null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Classifies the current change for the design system build, E2E and Design Alpha jobs.
 *
 * @remarks
 * On `push` to `main`, an otherwise non-charter push is compared with the latest verified
 * `design-alpha` deployment so an unverified charter change is never silently skipped.
 * Always fails safe to `design-changed=true` when the base commit is missing, the diff fails, or
 * any unexpected error occurs.
 */
export async function runDesignScope(
  env: NodeJS.ProcessEnv = process.env,
  cwd: string = process.cwd(),
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const {
    PR_BASE_SHA,
    PUSH_BEFORE_SHA,
    GITHUB_EVENT_NAME,
    GITHUB_REF,
    GITHUB_REPOSITORY,
    GITHUB_TOKEN,
    GITHUB_OUTPUT,
    GITHUB_STEP_SUMMARY,
  } = env;
  if (!GITHUB_OUTPUT) return;

  let decision = 'true';
  let catchup = 'false';
  let reason: string;
  const mainPush = GITHUB_EVENT_NAME === 'push' && GITHUB_REF === 'refs/heads/main';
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
      reason = 'No usable base commit, so the design system pipeline runs as usual.';
    } else {
      const paths = changedPaths(cwd, base);
      if (paths.length === 0) {
        reason = 'No changed file was found, so the design system pipeline runs as usual.';
      } else if (changesAffectDesignSystem(paths)) {
        reason = `Design system pipeline required: ${paths.length} changed file(s) affect the charter.`;
      } else if (mainPush) {
        if (!GITHUB_REPOSITORY || !GITHUB_TOKEN) {
          catchup = 'true';
          reason =
            'Cannot find the last verified Design Alpha deployment; the design system pipeline runs safely.';
        } else {
          const deployedSha = await latestVerifiedDesignAlphaSha(
            GITHUB_REPOSITORY,
            GITHUB_TOKEN,
            fetcher,
          );
          if (!deployedSha) {
            catchup = 'true';
            reason =
              'No verified Design Alpha deployment was found; the design system pipeline runs safely.';
          } else if (changesAffectDesignSystem(changedPaths(cwd, deployedSha))) {
            catchup = 'true';
            reason =
              'Design-relevant changes remain since the last verified Design Alpha deployment; the design build and deployment run.';
          } else {
            decision = 'false';
            reason = `Design system pipeline skipped: none of the ${paths.length} changed file(s) affect the charter, and no design change remains since the last verified Design Alpha deployment.`;
          }
        }
      } else {
        decision = 'false';
        reason = `Design system pipeline skipped: none of the ${paths.length} changed file(s) affect the charter.`;
      }
    }
  } catch (error) {
    if (mainPush) catchup = 'true';
    reason = `Could not establish the design system scope (${errorMessage(error)}); the design system pipeline runs safely.`;
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `design-changed=${decision}\ndesign-catchup=${catchup}\n`);
  console.log(reason);
}

function runCheckRange(args: readonly string[]): number {
  const [base, head] = args;
  if (!base || !head || isZeroSha(base) || isZeroSha(head)) {
    console.error('Usage: bun .github/ci/design-scope.ts --check-range <base> <head>');
    return 1;
  }
  const paths = changedPathsInRange(process.cwd(), base, head);
  const changed = changesAffectDesignSystem(paths);
  console.log(`design-changed=${changed}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--check-range') {
    process.exitCode = runCheckRange(process.argv.slice(3));
  } else {
    void runDesignScope(process.env, process.cwd());
  }
}
