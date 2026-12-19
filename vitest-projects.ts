/**
 * The unit suite's two Vitest projects, and the single source of truth for their
 * membership.
 *
 * @remarks
 * `vite.config.ts` declares two projects over `src/tests`:
 *
 * - **pure** — the logic-only suites listed below. They render no component, read
 *   no module-level state and never load dictionaries, so they run with
 *   `isolate: false`: one shared module registry per worker instead of a fresh
 *   evaluation of the whole graph for every file. That per-file re-evaluation was
 *   the suite's dominant cost (roughly a quarter of tracked run time).
 * - **dom** — everything else in `src/tests`, derived as "all test files minus
 *   this list". Those suites render components or touch application singletons
 *   (engine service, audio service, settings stores), so they keep per-file
 *   isolation and `src/tests/setup.ts` — the French-browser declaration and the
 *   French dictionary preload.
 *
 * The boundary is enforced by `src/tests/test-project-assignment.test.ts`: a file
 * that renders (`react-dom/server`), opts into `happy-dom`, reaches a stateful
 * application module — directly or through a barrel re-export, which the guard
 * follows — or asserts UI labels resolved from the browser language belongs to
 * **dom**, never to this list (`error-boundary.test.ts` is the precedent that
 * paid for this rule; seven more suites left the list when the guard learned to
 * follow re-exports and found them reaching the engine, i18n or preference
 * singletons through their module's barrel). The same guard enforces the dictionary
 * rule on the dom side: the setup declares the suite French and preloads only
 * the French dictionary (English falls back to the statically bundled default
 * table), so a dom suite asserting translated labels in another language must
 * warm that cache itself — the guard names the file and the line when a suite
 * calls `setLanguage` on another language without doing so. The game database
 * is deliberately allowed on both sides: its constructor has no side effects
 * and the suites only read `SAMPLE_GAMES` from it.
 *
 * A test file added to `src/tests` lands in **dom** automatically (the safe,
 * isolated project). Move it into this list only once it satisfies the rules
 * above; the guard test names the file and the line when the list drifts.
 */
export const PURE_TEST_FILES: readonly string[] = [
  'src/tests/agents-line-limit.test.ts',
  'src/tests/board-animation.test.ts',
  'src/tests/board-grid-markings.test.ts',
  'src/tests/capture-rollback-index.test.ts',
  'src/tests/ci-code-scope.test.ts',
  'src/tests/ci-failure-summary.test.ts',
  'src/tests/ci-tree-guard.test.ts',
  'src/tests/ci-ui-scope.test.ts',
  'src/tests/cloudflare-deployment.test.ts',
  'src/tests/completed-analysis-cache.test.ts',
  'src/tests/component-library-rules.test.ts',
  'src/tests/core-package.test.ts',
  'src/tests/core-string-utils.test.ts',
  'src/tests/design-system-rules.test.ts',
  'src/tests/design-tokens.test.ts',
  'src/tests/dev-service.test.ts',
  'src/tests/docs-integrity.test.ts',
  'src/tests/docs-site.test.ts',
  'src/tests/docs-workflow.test.ts',
  'src/tests/elo-estimator.test.ts',
  'src/tests/engine-resources.test.ts',
  'src/tests/format-commit-timestamp.test.ts',
  'src/tests/game-termination.test.ts',
  'src/tests/gemini-review-workflow.test.ts',
  'src/tests/generate-coverage-summary.test.ts',
  'src/tests/home-screen-tokens.test.ts',
  'src/tests/issue-templates.test.ts',
  'src/tests/module-boundaries.test.ts',
  'src/tests/opponent-level.test.ts',
  'src/tests/pgn-parser.test.ts',
  'src/tests/pv-arrow.test.ts',
  'src/tests/safe-url.test.ts',
  'src/tests/simulation-setup.test.ts',
  'src/tests/test-project-assignment.test.ts',
  'src/tests/time-control.test.ts',
  'src/tests/use-board-geometry.test.ts',
  'src/tests/verify-deployment.test.ts',
  'src/tests/visual-validation-config.test.ts',
  'src/tests/vite-config.test.ts',
  'src/tests/workflow-runner-image.test.ts',
  'src/tests/xiangqi-legality.test.ts',
  'src/tests/xiangqi-repetition.test.ts',
];
