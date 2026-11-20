/**
 * Decides whether a PR can change what the browser paints, so CI can skip the expensive
 * mobile Playwright suite on changes that cannot possibly move a pixel.
 *
 * @packageDocumentation
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/**
 * Paths whose changes reach neither the bundle nor the stylesheet.
 * Kept deliberately narrow: anything not listed here runs the mobile suite.
 */
const inertPaths: readonly RegExp[] = [
  /^\.github\//, // CI workflow, classifiers and runner helpers
  /^scripts\//, // Node scripts run by CI or by hand
  /^docs\//,
  /\.md$/,
  /^src\/tests\//, // Vitest suites are never bundled
  /^sonar-project\.properties$/,
  /^\.vscode\//,
  /^\.gitignore$/,
  /^\.gitattributes$/,
  /^\.editorconfig$/,
  /\.code-workspace$/,
];

/**
 * Core is DOM-free, but two subtrees still reach the screen: `game-mode` picks the rendered
 * screen and `i18n` supplies every visible string.
 */
const corePathsReachingTheScreen = /^packages\/core\/src\/(?:game-mode|i18n)\//;

/** A `.d.ts` file describes types only; it ships no runtime behaviour. */
const typeOnlyPath = /\.d\.ts$/;

/** Whether a single changed path is unable to alter what the browser lays out. */
export function isRenderingInertPath(path: string): boolean {
  if (!path) return false;
  if (typeOnlyPath.test(path)) return true;
  if (path.startsWith('packages/core/src/')) return !corePathsReachingTheScreen.test(path);
  return inertPaths.some((pattern) => pattern.test(path));
}

/** Whether at least one of the changed paths can affect the rendered UI. */
export function affectsRenderedUi(paths: readonly string[]): boolean {
  return paths.some((path) => !isRenderingInertPath(path));
}

/** Cumulative list of files a PR adds, edits, deletes or renames, relative to its base. */
export function changedPaths(cwd: string, baseSha: string): string[] {
  const output = execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', baseSha, 'HEAD'],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024 },
  );
  return output.split('\0').filter(Boolean);
}

function main(): void {
  const { PR_BASE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (!PR_BASE_SHA || !GITHUB_OUTPUT) return;

  // The mobile suite is skipped only on an explicit `false`; every other outcome runs it.
  let decision = 'true';
  let reason = 'The diff could not be classified, so the mobile suite runs as usual.';
  try {
    const paths = changedPaths(process.cwd(), PR_BASE_SHA);
    if (paths.length === 0) {
      reason = 'No changed file was found, so the mobile suite runs as usual.';
    } else if (affectsRenderedUi(paths)) {
      reason = `Mobile suite required: ${paths.length} changed file(s) include the app UI.`;
    } else {
      decision = 'false';
      reason = `Mobile suite skipped: none of the ${paths.length} changed file(s) can affect the rendered UI.`;
    }
  } catch {
    // Fail safe: an unreadable diff keeps the coverage rather than saving minutes.
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(GITHUB_OUTPUT, `ui-changed=${decision}\n`);
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
