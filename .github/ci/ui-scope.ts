/**
 * Decides which E2E suites a PR can affect, so CI skips browser runners that cannot
 * possibly observe a change.
 *
 * @packageDocumentation
 */
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { changedPaths } from './git-paths';

export { changedPaths } from './git-paths';

/** Per-project E2E execution flags for the four CI browser jobs. */
export interface E2eTargets {
  uiChanged: boolean;
  runUi: boolean;
  runEngine: boolean;
  runMobileChrome: boolean;
  runMobileSafari: boolean;
}

/**
 * Paths whose changes reach neither the bundle nor the stylesheet.
 * Kept deliberately narrow: anything not listed here runs the UI/mobile suites.
 */
const inertPaths: readonly RegExp[] = [
  /^\.github\//, // CI workflow, classifiers and runner helpers
  /^scripts\//, // Node scripts run by CI or by hand
  /^eslint\.config\.mjs$/, // Lint rules cannot change the rendered application
  /^docs\//,
  /\.md$/,
  /^src\/tests\//, // Vitest suites are never bundled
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
const coreEnginePath = /^packages\/core\/src\/engine\//;

/** A `.d.ts` file describes types only; it ships no runtime behaviour. */
const typeOnlyPath = /\.d\.ts$/;

/**
 * Paths that cannot affect the real WASM engine analysis spec (`e2e/engine-analysis.spec.ts`),
 * even though they affect UI or mobile specs.
 */
const engineInertAppPaths: readonly RegExp[] = [
  /^src\/index\.css$/,
  /^src\/modules\/audio\//,
  /^src\/modules\/board-ui\/(?:MobileBoardActionBar|MobileBoardSheet|MobileMoveStrip|CompactEvalStrip|LicenseModal|DarkModeToggle|ThemeSelector|ThemePreviewMini)\.tsx$/,
  /^src\/modules\/board-ui\/themes\.ts$/,
  /^packages\/core\/src\/i18n\/locales\//,
  /^public\/(?!engine\/|_headers$)/,
];

const e2eVisualOnlyPath = /^e2e\/mobile-visual\.spec\.ts(?:-snapshots\/|$)/;
const e2eEngineOnlyPath = /^e2e\/engine-analysis\.spec\.ts$/;
const e2eMobileOnlyPath = /^e2e\/mobile-layout\.spec\.ts$/;
const e2eDesktopUiSpecPath = /^e2e\/[^/]+\.spec\.ts$/;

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

/** Classifies a single path into the CI browser legs it can affect. */
export function e2eTargetsForPath(path: string): Omit<E2eTargets, 'uiChanged'> {
  if (!path) {
    return { runUi: true, runEngine: true, runMobileChrome: true, runMobileSafari: true };
  }
  if (typeOnlyPath.test(path)) {
    return { runUi: false, runEngine: false, runMobileChrome: false, runMobileSafari: false };
  }
  if (coreEnginePath.test(path)) {
    return { runUi: false, runEngine: true, runMobileChrome: false, runMobileSafari: false };
  }
  if (isRenderingInertPath(path) || e2eVisualOnlyPath.test(path)) {
    return { runUi: false, runEngine: false, runMobileChrome: false, runMobileSafari: false };
  }
  if (e2eEngineOnlyPath.test(path)) {
    return { runUi: false, runEngine: true, runMobileChrome: false, runMobileSafari: false };
  }
  if (e2eMobileOnlyPath.test(path)) {
    return { runUi: false, runEngine: false, runMobileChrome: true, runMobileSafari: true };
  }
  if (e2eDesktopUiSpecPath.test(path)) {
    return { runUi: true, runEngine: false, runMobileChrome: false, runMobileSafari: false };
  }
  if (engineInertAppPaths.some((pattern) => pattern.test(path))) {
    return { runUi: true, runEngine: false, runMobileChrome: true, runMobileSafari: true };
  }
  return { runUi: true, runEngine: true, runMobileChrome: true, runMobileSafari: true };
}

/** Computes the cumulative E2E targets across all changed files of a PR. */
export function classifyE2eTargets(paths: readonly string[]): E2eTargets {
  const result: E2eTargets = {
    uiChanged: affectsRenderedUi(paths),
    runUi: false,
    runEngine: false,
    runMobileChrome: false,
    runMobileSafari: false,
  };
  for (const path of paths) {
    const leg = e2eTargetsForPath(path);
    result.runUi ||= leg.runUi;
    result.runEngine ||= leg.runEngine;
    result.runMobileChrome ||= leg.runMobileChrome;
    result.runMobileSafari ||= leg.runMobileSafari;
  }
  return result;
}

function main(): void {
  const { PR_BASE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (!PR_BASE_SHA || !GITHUB_OUTPUT) return;

  // Fail safe: every leg runs unless an explicit `false` is emitted.
  let targets: E2eTargets = {
    uiChanged: true,
    runUi: true,
    runEngine: true,
    runMobileChrome: true,
    runMobileSafari: true,
  };
  let reason = 'The diff could not be classified, so all E2E suites run as usual.';
  try {
    const paths = changedPaths(process.cwd(), PR_BASE_SHA);
    if (paths.length === 0) {
      reason = 'No changed file was found, so all E2E suites run as usual.';
    } else {
      targets = classifyE2eTargets(paths);
      const selected = [
        targets.runUi && 'ui',
        targets.runEngine && 'engine',
        targets.runMobileChrome && 'mobile-chrome',
        targets.runMobileSafari && 'mobile-safari',
      ].filter(Boolean);
      reason =
        selected.length > 0
          ? `E2E scope (${paths.length} file(s)): running [${selected.join(', ')}].`
          : `E2E skipped: none of the ${paths.length} changed file(s) affect any CI browser suite.`;
    }
  } catch {
    // Fail safe: an unreadable diff keeps full coverage rather than saving minutes.
  }

  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${reason}\n`);
  appendFileSync(
    GITHUB_OUTPUT,
    [
      `ui-changed=${targets.uiChanged}`,
      `run-e2e-ui=${targets.runUi}`,
      `run-e2e-engine=${targets.runEngine}`,
      `run-e2e-mobile-chrome=${targets.runMobileChrome}`,
      `run-e2e-mobile-safari=${targets.runMobileSafari}`,
      '',
    ].join('\n'),
  );
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
