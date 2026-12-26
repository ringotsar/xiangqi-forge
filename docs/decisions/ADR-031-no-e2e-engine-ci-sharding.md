# Decision ADR-031 — Keep e2e-engine on a single CI runner (reject 2-runner sharding)

**Date**: 2026-12-22 · **Status**: ✅ Accepted · **Supersedes**: nothing

## 1. Decision

Keep the `e2e-engine` CI job (`chromium-engine`, real Fairy-Stockfish WebAssembly workers) on a single runner with `workers: 1`, and reduce its duration through in-suite optimizations (`plan-acceleration-tests-e2e.md`, Lot 6 / former option 3a) rather than splitting it across two CI runners (`--shard=1/2` and `--shard=2/2`).

## 2. What was rejected, and why

- **Two-runner Playwright sharding (`--shard=1/2` and `--shard=2/2`, former option 3b)**:
  - *Billed-minute cost*: this is a private repository under GitHub's 2,000 included monthly minutes, rounded up to the full minute per job. Adding a second runner duplicates checkout, Bun setup/install, `dist/` download, Playwright cache restore, and `apt` package installation on every run, adding an estimated **+1 to +2 billed minutes per CI execution** to save wall-clock time on the engine leg.
  - *Pipeline and governance complexity*: adding a matrix or second job duplicates the Chromium/`apt`/failure-report steps in `.github/workflows/ci.yml`, interacts with the runner-image guard (`src/tests/workflow-runner-image.test.ts`), and requires updating required status checks in GitHub ruleset `27398878` whenever check names change.
- **Increasing concurrency inside the single runner (`workers: 2` for `chromium-engine`)**:
  - Fairy-Stockfish WASM workers are multithreaded; running two searches simultaneously on a 2-vCPU CI runner causes CPU contention and unstable timing assertions (`playwright.config.ts`).

## 3. Revision condition

Reopen this decision only if, after Lot 6 of [`plan-acceleration-tests-e2e.md`](../roadmap/archive/plan-acceleration-tests-e2e.md) is fully delivered and measured in CI, the median `e2e-engine` duration remains the dominant critical-path bottleneck (for example, more than 60 s slower than the other browser legs) and the monthly GitHub Actions minute budget comfortably covers the extra runner.

## 4. What this decision does not settle

- Internal optimizations of `e2e/engine-analysis.spec.ts` (Lot 6 of `plan-acceleration-tests-e2e.md`).
- Sharding of any other CI browser job (`docs/reference/ci-cd-architecture.md`).
- The desktop-only scope of the engine Playwright suite (`ADR-008`).

## 5. References

- [`docs/reference/ci-cd-architecture.md`](../reference/ci-cd-architecture.md) (§3.D and §7)
- [`docs/explanation/ci-cd-e2e-analysis.md`](../explanation/ci-cd-e2e-analysis.md) (measured `e2e-engine` duration on 2026-11-18)
- [`docs/roadmap/archive/plan-acceleration-tests-e2e.md`](../roadmap/archive/plan-acceleration-tests-e2e.md) (Lot 6 — in-suite optimizations)
