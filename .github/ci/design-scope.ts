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
  /^packages\/core\/(?:package\.json|tsconfig\.json|src\/xiangqi-core\/)/,
  /^public\/(?:logo_circle\.(?:svg|png)|favicon\.(?:ico|png)|apple-touch-icon\.png|images\/home-backdrop\/xiangqi_forge_fond_(?:clair|sombre)(?:_mobile)?_(?:1920x1080|1080x1920)\.webp)$/,
  /^(?:package\.json|bun\.lock|bunfig\.toml|tsconfig(?:\.(?:tests|node))?\.json|vite\.config\.ts|playwright\.config\.ts|wrangler\.design\.json)$/,
  /^e2e\/design-system\.spec\.ts$/,
  /^\.github\/workflows\/ci\.yml$/,
  /^\.github\/actions\/apt-archive-cache\//,
  /^\.github\/ci\/(?:design-scope|code-scope|ui-scope|git-paths|comment-only)\.ts$/,
  /^docs\/reference\/design-system(?:\.html|-rules\.js)$/,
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
  /^docs\/reference\/design-system(?:\.html|-rules\.js)$/,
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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Classifies the current change for the design system build and E2E jobs.
 *
 * @remarks
 * Always fails safe to `design-changed=true` when the base commit is missing, the diff fails, or
 * any unexpected error occurs.
 */
export async function runDesignScope(
  env: NodeJS.ProcessEnv = process.env,
  cwd: string = process.cwd(),
): Promise<void> {
  const { PR_BASE_SHA, PUSH_BEFORE_SHA, GITHUB_EVENT_NAME, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } =
    env;
  if (!GITHUB_OUTPUT) return;

  let decision = 'true';
  let reason: string;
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
      } else {
        decision = 'false';
        reason = `Design system pipeline skipped: none of the ${paths.length} changed file(s) affect the charter.`;
      }
    }
  } catch (error) {
    reason = `Could not establish the design system scope (${errorMessage(error)}); the design system pipeline runs safely.`;
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `design-changed=${decision}\n`);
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
