/**
 * Decides which E2E suites a PR can affect, so CI skips browser runners that cannot
 * possibly observe a change.
 *
 * @packageDocumentation
 */
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { changedPaths } from './git-paths';

export { changedPaths } from './git-paths';

/** Which slice of the `chromium-ui` Playwright project has to run inside `e2e-ui`. */
export type E2eUiScope = 'none' | 'charter' | 'app' | 'all';

/** Per-project E2E execution flags for the four CI browser jobs. */
export interface E2eTargets {
  uiChanged: boolean;
  runUi: boolean;
  uiScope: E2eUiScope;
  uiSpecs: string[];
  runEngine: boolean;
  runMobileChrome: boolean;
  runMobileSafari: boolean;
}

/** Browser legs triggered by a single changed path. */
export type E2eLegFlags = Pick<
  E2eTargets,
  'runUi' | 'runEngine' | 'runMobileChrome' | 'runMobileSafari'
>;

/**
 * Paths whose changes reach neither the bundle, the stylesheet nor the standalone design charter.
 * Kept deliberately narrow: anything not listed here runs the UI/mobile suites.
 */
const inertPaths: readonly RegExp[] = [
  /^\.github\//, // CI workflow, classifiers and runner helpers
  /^scripts\//, // Node scripts run by CI or by hand
  /^eslint\.config\.mjs$/, // Lint rules cannot change the rendered application
  /^docs\/(?!reference\/design-system(?:\.html|-rules\.js)$)/,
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

const charterDocPath = /^docs\/reference\/design-system(?:\.html|-rules\.js)$/;
const e2eCharterSpecPath = /^e2e\/design-system\.spec\.ts$/;
const e2eVisualOnlyPath = /^e2e\/mobile-visual\.spec\.ts(?:-snapshots\/|$)/;
const e2eEngineOnlyPath = /^e2e\/engine-analysis\.spec\.ts$/;
const e2eMobileOnlyPath = /^e2e\/mobile-layout\.spec\.ts$/;
const e2eDesktopUiSpecPath = /^e2e\/[^/]+\.spec\.ts$/;

/**
 * Paths that can affect the application's desktop UI specs, but cannot affect the standalone
 * `file://` design reference (`docs/reference/design-system.html`), which only loads
 * `./design-system-rules.js` and `../../public/logo_circle.svg`.
 */
const appOnlyUiPaths: readonly RegExp[] = [
  /^src\//,
  /^packages\/core\/src\/(?:game-mode|i18n)\//,
  /^public\/(?!logo_circle\.svg$)/,
  /^e2e\/(?:pages|support)\//,
  /^index\.html$/,
  /^vite\.config\.ts$/,
  /^tailwind\.config\.[cm]?[jt]s$/,
  /^tsconfig(?:\..+)?\.json$/,
  /^wrangler\.json$/,
];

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
export function e2eTargetsForPath(path: string): E2eLegFlags {
  if (!path) {
    return { runUi: true, runEngine: true, runMobileChrome: true, runMobileSafari: true };
  }
  if (typeOnlyPath.test(path)) {
    return { runUi: false, runEngine: false, runMobileChrome: false, runMobileSafari: false };
  }
  if (coreEnginePath.test(path)) {
    return { runUi: false, runEngine: true, runMobileChrome: false, runMobileSafari: false };
  }
  if (charterDocPath.test(path) || e2eCharterSpecPath.test(path)) {
    return { runUi: true, runEngine: false, runMobileChrome: false, runMobileSafari: false };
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

function isDesktopUiSpec(path: string): boolean {
  return (
    e2eDesktopUiSpecPath.test(path) &&
    !e2eVisualOnlyPath.test(path) &&
    !e2eEngineOnlyPath.test(path) &&
    !e2eMobileOnlyPath.test(path)
  );
}

/** Computes the cumulative E2E targets across all changed files of a PR. */
export function classifyE2eTargets(paths: readonly string[]): E2eTargets {
  let runAppUi = false;
  let runCharterUi = false;
  let hasNonSpecUiChange = false;
  const desktopSpecs = new Set<string>();

  const result: E2eTargets = {
    uiChanged: affectsRenderedUi(paths),
    runUi: false,
    uiScope: 'none',
    uiSpecs: [],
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

    if (!leg.runUi) continue;

    if (charterDocPath.test(path)) {
      runCharterUi = true;
      hasNonSpecUiChange = true;
    } else if (e2eCharterSpecPath.test(path)) {
      runCharterUi = true;
      desktopSpecs.add(path);
    } else if (isDesktopUiSpec(path)) {
      runAppUi = true;
      desktopSpecs.add(path);
    } else if (appOnlyUiPaths.some((pattern) => pattern.test(path))) {
      runAppUi = true;
      hasNonSpecUiChange = true;
    } else {
      // Shared inputs (`public/logo_circle.svg`, `playwright.config.ts`, `package.json`,
      // `bun.lock`) and any unclassified file fail safe to running both UI slices.
      runAppUi = true;
      runCharterUi = true;
      hasNonSpecUiChange = true;
    }
  }

  if (runAppUi && runCharterUi) {
    result.uiScope = 'all';
  } else if (runCharterUi) {
    result.uiScope = 'charter';
  } else if (runAppUi) {
    result.uiScope = 'app';
  }

  if (!hasNonSpecUiChange && desktopSpecs.size > 0) {
    result.uiSpecs = [...desktopSpecs].sort((a, b) => a.localeCompare(b));
  }

  return result;
}

/** Classifies a diff and writes the browser target outputs for GitHub Actions. */
export function runUiScope(
  env: NodeJS.ProcessEnv = process.env,
  cwd: string = process.cwd(),
): void {
  const { PR_BASE_SHA, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = env;
  if (!PR_BASE_SHA || !GITHUB_OUTPUT) return;

  // Fail safe: every leg and both desktop UI slices run unless an explicit narrower scope is proven.
  let targets: E2eTargets = {
    uiChanged: true,
    runUi: true,
    uiScope: 'all',
    uiSpecs: [],
    runEngine: true,
    runMobileChrome: true,
    runMobileSafari: true,
  };
  let reason = 'The diff could not be classified, so all E2E suites run as usual.';
  try {
    const paths = changedPaths(cwd, PR_BASE_SHA);
    if (paths.length === 0) {
      reason = 'No changed file was found, so all E2E suites run as usual.';
    } else {
      targets = classifyE2eTargets(paths);
      if (
        targets.uiSpecs.length > 0 &&
        targets.uiSpecs.some((spec) => !existsSync(join(cwd, spec)))
      ) {
        // A deleted or renamed-away spec file does not exist on disk: fall back to the computed
        // slice rather than handing Playwright a missing path.
        targets = { ...targets, uiSpecs: [] };
      }
      const uiLabel =
        targets.uiSpecs.length > 0
          ? `ui:${targets.uiScope}(${targets.uiSpecs.join(',')})`
          : `ui:${targets.uiScope}`;
      const selected = [
        targets.runUi && uiLabel,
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
      `e2e-ui-scope=${targets.uiScope}`,
      `e2e-ui-specs=${targets.uiSpecs.join(',')}`,
      `run-e2e-engine=${targets.runEngine}`,
      `run-e2e-mobile-chrome=${targets.runMobileChrome}`,
      `run-e2e-mobile-safari=${targets.runMobileSafari}`,
      '',
    ].join('\n'),
  );
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) runUiScope();
