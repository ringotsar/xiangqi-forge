import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const usePreviewServer = isCI || process.env.E2E_PREVIEW === '1';
const e2eTarget = process.env.E2E_TARGET ?? '';
const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uiSpecsPatterns = (process.env.E2E_UI_SPECS ?? '')
  .split(',')
  .map((entry) => entry.trim())
  .filter((entry) => /^e2e\/[A-Za-z0-9._-]+\.spec\.ts$/.test(entry))
  .map((entry) => new RegExp(`(?:^|/)${escapeRegExp(entry)}$`));
const uiTestMatch = uiSpecsPatterns.length > 0 ? uiSpecsPatterns : undefined;
const uiTestIgnore = [
  /engine-analysis\.spec\.ts/,
  /mobile-.*\.spec\.ts/,
  /design-system\.spec\.ts/,
];

function readSelectedProjects(argv: readonly string[]): string[] {
  const projects: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    if (arg.startsWith('--project=')) {
      const value = arg.slice('--project='.length).trim();
      if (value) projects.push(value);
    } else if (arg === '--project') {
      const next = argv[i + 1]?.trim();
      if (next) {
        projects.push(next);
        i += 1;
      }
    }
  }
  return projects;
}

const selectedProjects = readSelectedProjects(process.argv.slice(2));
const needDesignServer =
  e2eTarget === 'design' ||
  (selectedProjects.length === 0 && e2eTarget !== 'app') ||
  selectedProjects.includes('chromium-design');
const needAppServer =
  e2eTarget === 'app' ||
  (selectedProjects.length === 0 && e2eTarget !== 'design') ||
  selectedProjects.some((project) => project !== 'chromium-design');

const appWebServer = {
  // In CI (or locally with E2E_PREVIEW=1), serve the production bundle instead
  // of the dev server: every page load is faster (no on-the-fly transform) and
  // the suite validates exactly what players receive. Requires `bun run build`
  // (or `bun run build:vite`) before running Playwright in preview mode.
  command: usePreviewServer
    ? 'bun run preview -- --host 127.0.0.1 --port 5173 --strictPort'
    : 'bun run dev -- --host 127.0.0.1 --port 5173 --strictPort',
  url: 'http://127.0.0.1:5173',
  reuseExistingServer: !usePreviewServer,
  timeout: 30_000,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
};

const designWebServer = {
  command: usePreviewServer
    ? 'bun run design:preview -- --host 127.0.0.1 --port 5174 --strictPort'
    : 'bun run design:dev -- --host 127.0.0.1 --port 5174 --strictPort',
  url: 'http://127.0.0.1:5174',
  reuseExistingServer: !usePreviewServer,
  timeout: 30_000,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
};

const activeWebServers = [
  ...(needAppServer ? [appWebServer] : []),
  ...(needDesignServer ? [designWebServer] : []),
];

/**
 * See https://playwright.dev/docs/test-configuration.
 *
 * CI speed strategy (see docs/reference/ci-cd-architecture.md):
 * - UI specs run on 2 workers in parallel (CI runners have 2-4 vCPUs).
 * - engine-analysis.spec.ts drives the real multithreaded Stockfish WASM
 *   workers with strict timing assertions, so it runs alone on a single
 *   worker: no CPU contention, no flaky timing reads.
 * - In CI, each project runs in its own matrix leg on its own runner, via
 *   `bun run test:e2e:chromium-ui` / `bun run test:e2e:chromium-engine`.
 *   `--no-deps` keeps the engine job from re-running the UI project.
 * - Locally, `bun run test:e2e` still runs both projects sequentially
 *   (engine after UI, via `dependencies` below).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  // One retry, locally as in CI: it records the trace and the video of a failure.
  // Not two: a second retry turns a genuinely flaky test into a green run, and the
  // log is then the only place the failure still exists. A test that needs a retry
  // should be fixed, not retried into silence.
  retries: 1,
  // A test that passes only on retry is reported as flaky: CI stays green, a
  // local run fails.
  failOnFlakyTests: !isCI,
  ...(isCI ? { workers: 2 } : {}),
  reporter: [
    ['list'],
    // Annotates failing tests on the pull request, including mobile jobs whose
    // raw logs are not always retrievable.
    ['github'],
    // No HTML reporter by default: it was generated on every run (green
    // included) but only uploaded on failure in CI — produced then thrown
    // away. Failure diagnostics use the `github` annotations above plus the
    // raw `test-results/` artifacts uploaded by the workflow on failure
    // (traces/videos on first retry, screenshots and error contexts on
    // failure). Generate the HTML report on demand with
    // `playwright test --reporter=html` (output in `playwright-report/`).
  ],
  timeout: 45_000,
  // Comparisons must fail when references are absent. Only the explicit
  // test:e2e:visual:update command may create or replace reviewed baselines.
  updateSnapshots: 'none',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
    },
  },
  use: {
    baseURL: 'http://127.0.0.1:5173',
    // The interface language is now detected from the browser hints when nothing is
    // stored, so the suite declares one instead of inheriting Chromium's: the specs
    // read French labels, and `bun run screenshots:generate` captures with the same
    // locale. This also exercises the detection end to end on every run.
    locale: 'fr-FR',
    trace: 'on-first-retry',
    // Failures only. Passing tests also skip the capture Playwright would take and
    // discard: see e2e/support/fixtures.ts.
    screenshot: 'only-on-failure',
    // Video stays enabled (decision of 21 Nov 2026: it is the only record of gesture, scroll and
    // rhythm), but only on retry (`on-first-retry`, aligned with `trace`): passing tests never
    // encode video, and a broken test stores one failure video instead of two.
    // See docs/reference/ci-cd-architecture.md §4.
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium-ui',
      ...(uiTestMatch ? { testMatch: uiTestMatch } : {}),
      testIgnore: uiTestIgnore,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-engine',
      testMatch: /engine-analysis\.spec\.ts/,
      dependencies: ['chromium-ui'],
      fullyParallel: false,
      workers: 1,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium-design',
      testMatch: /design-system\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:5174' },
    },
    {
      name: 'mobile-chrome',
      testMatch: /mobile-layout\.spec\.ts/,
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'mobile-safari',
      testMatch: /mobile-layout\.spec\.ts/,
      // WebKit (CI on macOS 26) runs the @webkit smoke subset (layout, SVG, unforced touch,
      // COI/SAB, 100dvh, bfcache, fr/zh-CN sheet tabs); mobile-chrome runs the full 34-test suite.
      grep: /@webkit/,
      use: { ...devices['iPhone 14'] },
    },
    {
      name: 'mobile-chrome-visual',
      testMatch: /mobile-visual\.spec\.ts/,
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'mobile-safari-visual',
      testMatch: /mobile-visual\.spec\.ts/,
      use: { ...devices['iPhone 14'] },
    },
  ],
  ...(activeWebServers.length === 1
    ? { webServer: activeWebServers[0] }
    : activeWebServers.length > 1
      ? { webServer: activeWebServers }
      : {}),
});
