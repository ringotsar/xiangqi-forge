/**
 * Decides which E2E suites a change can affect, so CI skips browser runners that cannot
 * possibly observe it.
 *
 * @packageDocumentation
 */
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDesignOnlyPath, isDesignSystemPath } from './design-scope';
import { changedPaths, isZeroSha } from './git-paths';

export { changedPaths } from './git-paths';

/** Per-project E2E execution flags for the five CI browser jobs. */
export interface E2eTargets {
  uiChanged: boolean;
  runUi: boolean;
  uiSpecs: string[];
  runEngine: boolean;
  runMobileChrome: boolean;
  runMobileSafari: boolean;
  runDesign: boolean;
}

/** Browser legs triggered by a single changed path. */
export type E2eLegFlags = Pick<
  E2eTargets,
  'runUi' | 'runEngine' | 'runMobileChrome' | 'runMobileSafari' | 'runDesign'
>;

/**
 * Paths whose changes reach neither the bundle, the stylesheet nor the design system app,
 * and cannot alter how `ci.yml` runs the browser jobs.
 * Kept deliberately narrow: anything not listed here runs the matching suites.
 */
const inertPaths: readonly RegExp[] = [
  /^\.github\/workflows\/(?!ci\.yml$)/, // Non-CI workflows cannot affect ci.yml browser jobs
  /^\.github\/ci\/(?!(?:ui-scope|design-scope|git-paths|comment-only|resolve-executable)\.ts$)/, // Non-browser CI scripts & tests
  /^\.github\/(?:ISSUE_TEMPLATE|agents)\//,
  /^\.github\/dependabot\.yml$/,
  /^\.github\/actionlint\.yaml$/,
  /^scripts\//, // Node scripts run by CI or by hand
  /^bunfig\.toml$/, // Lint rules cannot change the rendered application
  /^typedoc\.json$/, // API docs generator config
  /^tsconfig\.(?:tests|node)\.json$/, // Test/tooling TS configs are never bundled
  /^wrangler(?:\.docs)?\.json$/, // Validated by wrangler --dry-run in build; Playwright uses vite preview, not Workers routing (assets.not_found_handling/routes still affect production routing). wrangler.design.json is handled via isDesignOnlyPath.
  /^\.prettierrc(?:\..+)?$/,
  /^\.prettierignore$/,
  /^osv-scanner\.toml$/,
  /^docs\//,
  /\.md$/,
  /^assets-src\//, // Offline source artwork, never imported by the bundle
  /^LICENSE$/,
  /^src\/tests\//, // Unit test suites are never bundled
  /^\.vscode\//,
  /^\.agents\//,
  /^\.opencode\//,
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
  /^src\/modules\/board-ui\/MobileBoardActionBar\.tsx$/,
  /^src\/modules\/board-ui\/mobile-buttons-props\.ts$/,
  /^src\/modules\/board-ui\/mobile-match-state-actions\.tsx$/,
  /^src\/modules\/board-ui\/mobile-playback-simulation-actions\.tsx$/,
  /^src\/modules\/app-shell\/MobileBoardSheet\.tsx$/,
  /^src\/modules\/app-shell\/MobileSheetMovesActions\.tsx$/,
  /^src\/modules\/app-shell\/MobileSheetOptionsPanel\.tsx$/,
  /^src\/modules\/board-ui\/MobileMoveStrip\.tsx$/,
  /^src\/modules\/board-ui\/CompactEvalStrip\.tsx$/,
  /^src\/modules\/board-ui\/LicenseModal\.tsx$/,
  /^src\/modules\/board-ui\/DarkModeToggle\.tsx$/,
  /^src\/modules\/board-ui\/ThemeSelector\.tsx$/,
  /^src\/modules\/board-ui\/ThemePreviewMini\.tsx$/,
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
export function e2eTargetsForPath(path: string): E2eLegFlags {
  if (!path) {
    return {
      runUi: true,
      runEngine: true,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign: true,
    };
  }
  if (typeOnlyPath.test(path)) {
    return {
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    };
  }
  const runDesign = isDesignSystemPath(path);
  if (isDesignOnlyPath(path)) {
    return {
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: true,
    };
  }
  if (coreEnginePath.test(path)) {
    return {
      runUi: false,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    };
  }
  if (isRenderingInertPath(path) || e2eVisualOnlyPath.test(path)) {
    return {
      runUi: false,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign,
    };
  }
  if (e2eEngineOnlyPath.test(path)) {
    return {
      runUi: false,
      runEngine: true,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    };
  }
  if (e2eMobileOnlyPath.test(path)) {
    return {
      runUi: false,
      runEngine: false,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign: false,
    };
  }
  if (e2eDesktopUiSpecPath.test(path)) {
    return {
      runUi: true,
      runEngine: false,
      runMobileChrome: false,
      runMobileSafari: false,
      runDesign: false,
    };
  }
  if (engineInertAppPaths.some((pattern) => pattern.test(path))) {
    return {
      runUi: true,
      runEngine: false,
      runMobileChrome: true,
      runMobileSafari: true,
      runDesign,
    };
  }
  return {
    runUi: true,
    runEngine: true,
    runMobileChrome: true,
    runMobileSafari: true,
    runDesign,
  };
}

function isDesktopUiSpec(path: string): boolean {
  return (
    e2eDesktopUiSpecPath.test(path) &&
    !isDesignOnlyPath(path) &&
    !e2eVisualOnlyPath.test(path) &&
    !e2eEngineOnlyPath.test(path) &&
    !e2eMobileOnlyPath.test(path)
  );
}

/** Computes the cumulative E2E targets across all changed files of a PR. */
export function classifyE2eTargets(paths: readonly string[]): E2eTargets {
  let hasNonSpecUiChange = false;
  const desktopSpecs = new Set<string>();

  const result: E2eTargets = {
    uiChanged: affectsRenderedUi(paths),
    runUi: false,
    uiSpecs: [],
    runEngine: false,
    runMobileChrome: false,
    runMobileSafari: false,
    runDesign: false,
  };
  for (const path of paths) {
    const leg = e2eTargetsForPath(path);
    result.runUi ||= leg.runUi;
    result.runEngine ||= leg.runEngine;
    result.runMobileChrome ||= leg.runMobileChrome;
    result.runMobileSafari ||= leg.runMobileSafari;
    result.runDesign ||= leg.runDesign;

    if (!leg.runUi) continue;

    if (isDesktopUiSpec(path)) {
      desktopSpecs.add(path);
    } else {
      hasNonSpecUiChange = true;
    }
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
  const { PR_BASE_SHA, PUSH_BEFORE_SHA, GITHUB_EVENT_NAME, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } =
    env;
  if (!GITHUB_OUTPUT) return;

  // On `pull_request` events (`synchronize` in particular), GitHub populates `github.event.before`
  // with the previous commit on the PR branch. Using `PUSH_BEFORE_SHA` there would diff only the
  // latest commit and let a trailing inert commit skip E2E for earlier UI commits.
  const base =
    GITHUB_EVENT_NAME === 'pull_request'
      ? PR_BASE_SHA
      : GITHUB_EVENT_NAME === 'push'
        ? PUSH_BEFORE_SHA
        : isZeroSha(PUSH_BEFORE_SHA)
          ? PR_BASE_SHA
          : PUSH_BEFORE_SHA;

  // Fail safe: every leg runs unless an explicit narrower scope is proven.
  let targets: E2eTargets = {
    uiChanged: true,
    runUi: true,
    uiSpecs: [],
    runEngine: true,
    runMobileChrome: true,
    runMobileSafari: true,
    runDesign: true,
  };
  let reason = 'The diff could not be classified, so all E2E suites run as usual.';
  try {
    if (!base || isZeroSha(base)) {
      reason = 'No usable base commit, so all E2E suites run as usual.';
    } else {
      const paths = changedPaths(cwd, base);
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
        const uiLabel = targets.uiSpecs.length > 0 ? `ui(${targets.uiSpecs.join(',')})` : 'ui';
        const selected = [
          targets.runUi && uiLabel,
          targets.runEngine && 'engine',
          targets.runMobileChrome && 'mobile-chrome',
          targets.runMobileSafari && 'mobile-safari',
          targets.runDesign && 'design',
        ].filter(Boolean);
        reason =
          selected.length > 0
            ? `E2E scope (${paths.length} file(s)): running [${selected.join(', ')}].`
            : `E2E skipped: none of the ${paths.length} changed file(s) affect any CI browser suite.`;
      }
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
      `e2e-ui-specs=${targets.uiSpecs.join(',')}`,
      `run-e2e-engine=${targets.runEngine}`,
      `run-e2e-mobile-chrome=${targets.runMobileChrome}`,
      `run-e2e-mobile-safari=${targets.runMobileSafari}`,
      `run-e2e-design=${targets.runDesign}`,
      '',
    ].join('\n'),
  );
  console.log(reason);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) runUiScope();
