# ADR-029 — Replace Vitest with `bun test` (Bun 1.5.0) and drop the `pure`/`dom` split

- **Status:** Accepted
- **Date:** 2026-12-19
- **Supersedes:** Lot 5 no-go decision in [`plan-migration-bun-1-5.md`](../roadmap/archive/plan-migration-bun-1-5.md)
- **Context:** PR #299, [`TD-002`](../reference/dette-technique.md)

---

## 1. Context

The repository had already moved formatting (`bun fmt`), type checking (`bun check`) and linting (`bun lint`) to Bun `1.5.0` ([`plan-migration-bun-1-5.md`](../roadmap/archive/plan-migration-bun-1-5.md)). Unit and integration tests still ran on **Vitest 5.1.2** with `@vitest/coverage-v8`, split into two projects (`pure` and `dom`) maintained manually in `vitest-projects.ts` and guarded by `src/tests/test-project-assignment.test.ts`.

With Bun `1.5.0`'s built-in `bun test` runner supporting Vitest-compatible APIs, `--parallel`, `--isolate=global`, `--environment=happy-dom`, and per-file `// @vitest-environment node` overrides, we re-evaluated migrating the entire unit suite to `bun test` and removing `vitest` / `@vitest/coverage-v8`.

## 2. Decisions

1. **Replace Vitest with `bun test` (Bun `1.5.0`).**
   - Remove `vitest` and `@vitest/coverage-v8` from `devDependencies`; add `@types/bun` isolated in `tsconfig.tests.json` (production `src/` stays free of Bun globals; `tsconfig.node.json` stays limited to `["node"]`).
   - Rewrite all test imports from `'vitest'` to `'bun:test'` (128 files under `src/tests/`).
   - Run coverage with `bun test --coverage --coverage-reporter=text --coverage-reporter=lcov` and enforce the preserved global floors (`lines >= 88 %`, `functions >= 81 %`) inside `scripts/ci/generate-coverage-summary.mjs` with strict per-record LCOV validation.
   - Accept temporarily suspending `statements >= 87 %` and `branches >= 80 %` (plus the absence of `coverage.include` for unimported files), tracked as **`TD-002`** in [`dette-technique.md`](../reference/dette-technique.md) until [`oven-sh/bun#7100`](https://github.com/oven-sh/bun/issues/7100) lands.
   - Keep the GitHub Actions job display name `Unit & Integration Tests (Vitest)` in `.github/workflows/ci.yml` until ruleset `27398878` is updated.
   - Format `ChildDrawingSun` SVG ray coordinates with `.toFixed(2)` (`src/modules/board-ui/board-drawing.tsx`) so `board-markup-parity.test.tsx` produces identical markup across V8 and JavaScriptCore.
   - Keep `src/tests/dev-service.test.ts` out of default `bun run test` / `bun run test:coverage` (exposed via `bun run test:dev-service`, and run conditionally in CI with fail-safe fallback when `scripts/dev/`, its test, or test/CI config changes).

2. **Drop the `pure`/`dom` project split (`vitest-projects.ts`).**
   - Delete `vitest-projects.ts` and simplify `src/tests/test-project-assignment.test.ts` to keep only the `setLanguage` / dictionary-cache preload guard.
   - Run the 125 default test files in a single command:
     ```bash
     bun test --parallel --isolate=global --environment=happy-dom --preload ./src/tests/setup.ts --path-ignore-patterns='**/dev-service.test.ts' src/tests/
     ```
   - Use `// @vitest-environment node` per file only for suites that must not expose DOM globals such as `Worker` (`engine-settings.test.ts`, `engine-ui-integration.test.tsx`).
   - Do **not** spawn `git` inside `src/tests/setup.ts`: supply constant `FALLBACK_TEST_METADATA` instead.
   - Keep the `loadDictionary('fr')` preload in `src/tests/setup.ts`.

## 3. Benchmarks (local Windows, Bun `1.5.0`, base commit `a08caa9`)

All comparisons were run sequentially (no CPU contention) on the same machine.

### 3.1 Runner comparison (no coverage)

| Suite | Files | Runner / mode | Duration |
| :--- | :--- | :--- | :--- |
| Full suite without `dev-service.test.ts` | 125 | Vitest `5.1.2` (`main`, parallel by default) | **44.57 s** |
| Full suite without `dev-service.test.ts` | 125 | `bun test` (sequential, `--isolate=global`) | **69.11 s** (+55 %) |
| Full suite without `dev-service.test.ts` | 125 | `bun test --parallel` (with per-file `git` calls) | **29.59 s** (−34 %) |
| `dev-service.test.ts` alone | 1 | Vitest `5.1.2` (`main`) | **77.38 s** |
| `dev-service.test.ts` alone | 1 | `bun test` | **80.53 s** |

### 3.2 Coverage & `setup.ts` measurements (125 files, without `dev-service.test.ts`)

| Variant | Duration | Notes |
| :--- | :--- | :--- |
| `bun run test:coverage` (`--parallel`, before removing `git` in `setup.ts`) | **27.84 s** | `lines: 92.12 %`, `functions: 86.58 %` |
| `bun run test` (with per-file `git` calls in `setup.ts`) | **27.52 s** | 125 `git` invocations (`fatal: gitfile...` in sandbox) |
| `bun run test` (without `git` calls — constant `FALLBACK_TEST_METADATA`) | **20.99 s** | **−6.53 s (−24 %)**; −53 % vs Vitest (`44.57 s`) |
| `bun run test` (temporary preload **without** `loadDictionary('fr')`) | **22.65 s** | +48 i18n failures; preload adds no measurable overhead |

### 3.3 Single command vs split `pure`/`dom` (125 files: 42 `pure`, 83 `dom`)

| Strategy | Duration | Notes |
| :--- | :--- | :--- |
| **A — Single command** (`--parallel --isolate=global --environment=happy-dom --preload ./src/tests/setup.ts`) | **21.92 s** | Idle workers pick up `dom` suites while slow `ci-*-scope` tests run |
| **B — Two commands** (`42 pure` with `--no-isolate`, no `setup.ts`: `14.87 s` + `83 dom`: `8.97 s`) | **23.85 s** | **+1.93 s (+9 % slower)** due to barrier between batches and second worker-pool startup |

## 4. Consequences

- **Positive:** removes `vitest` and `@vitest/coverage-v8`, cuts the 125-file unit suite from **44.57 s** to **~21–22 s** (**−53 %**), eliminates the 42-file manual `vitest-projects.ts` list, and removes `npx vitest` download from `docs-only` CI checks.
- **Negative / Accepted debt:** `statements` (`87 %`) and `branches` (`80 %`) thresholds are temporarily suspended and unimported files are omitted from `coverage/lcov.info` (`TD-002`, `oven-sh/bun#7100`).

## 5. Revision condition

Revisit `TD-002` and re-enable `statements`/`branches` thresholds in `scripts/ci/generate-coverage-summary.mjs` once a Bun release shipping [`oven-sh/bun#7100`](https://github.com/oven-sh/bun/issues/7100) is adopted. Revisit the single-command strategy only if `setup.ts` or `happy-dom` startup ever becomes a measured bottleneck.
