# Decision ADR-030 — Migrate the design reference to a compiled SPA and extract `@xiangqi-forge/ui`

**Date**: 2026-12-21 · **Status**: ✅ Accepted ·
**Supersedes**: [`ADR-026`](./ADR-026-visual-design-reference.md) (static HTML format only; §1 visual direction preserved), [`ADR-027`](./ADR-027-component-library-home.md) (Option A — reopens Option B), [`ADR-028`](./ADR-028-design-system-online-publication.md) (static preparation and separate manual workflow)

## 1. Decision

Replace the static monolithic reference (`docs/reference/design-system.html`) with a compiled client-side React + Vite + Tailwind CSS v4 application under `apps/design-system/` (Option 3A), and reopen [`ADR-027`](./ADR-027-component-library-home.md) Option B by extracting the shared React UI primitives and their common token/primitive stylesheet into a workspace package `packages/ui/` (`@xiangqi-forge/ui`, Option 1A).

`packages/core` and `packages/design` remain strictly pure TypeScript with zero React, DOM, storage, or Node dependencies. `packages/ui` is explicitly scoped as a web React leaf package that may depend only on `react`, `react-dom`, and `@xiangqi-forge/design`. `apps/design-system/` imports only workspace packages (`@xiangqi-forge/core`, `@xiangqi-forge/design`, `@xiangqi-forge/ui`) and never imports from `src/`.

**Non-overwrite rule (target vs. current app UI).** The design system remains the validated **target visual direction** for the future application redesign ([`ADR-026`](./ADR-026-visual-design-reference.md) §1). No target charter visual (such as the interactive board lab or enriched component states) may be overwritten or downgraded to match older, unrefactored application components. Each element is classified explicitly in `apps/design-system/src/content/parity-registry.ts` under three tiers: `aligned` (1:1 shared package reuse), `partial` (shared primitive with documented gaps), and `target` (preserved target rendering under `apps/design-system/src/targets/` powered by `@xiangqi-forge/core` and `@xiangqi-forge/design`).

**Selective CI and unified promotion.** Design system builds and Playwright tests (`chromium-design`) run only when files that can affect the charter change. Pushes to `main` touching the charter deploy automatically to `design.alpha.xiangqiforge.com` and run HTTP + SHA-256 verification (`--profile design`, without dedicated `*-rollback` environments, Option 4A). Production promotion moves into `.github/workflows/promote.yml` with three targets (`beta`, `production`, `design`, retiring `.github/workflows/design.yml`, Option 2B) while keeping app and charter deployments strictly independent: promoting `design` never touches the app, and promoting `production` deploys `design.xiangqiforge.com` only when the charter changed since its last production deployment.

## 2. What was rejected, and why

* **Keeping `src/modules/ui-primitives/` inside `src/` with relative imports from `apps/design-system/` (Option 1B).** Rejected because the owner selected formal workspace sharing (`@xiangqi-forge/ui`) now, fulfilling `ADR-027` §4 and preparing stable imports ahead of moving the main app to `apps/web/` (`C-15`).
* **Second Vite entry point under `src/design-system/` (Option 1C).** Rejected because it mixes charter and product code under `src/` and weakens selective CI classification.
* **Replacing charter target UIs with current unrefactored `src/modules/board-ui/` components.** Rejected because the current application has not yet completed the visual redesign; doing so would erase validated target work (e.g. advanced board overlays, Multi-PV arrows, and enriched component states).
* **Static pre-rendering (SSR/SSG) for no-JS viewing (Option 3B).** Rejected to avoid imposing SSR compatibility constraints across DOM-dependent UI primitives and board components; textual design rules remain readable as plain source files in the repository.
* **Keeping `.github/workflows/design.yml` separate from `.github/workflows/promote.yml` (Options 2A/2C).** Rejected because separate workflows do not share a GitHub Actions concurrency lock for the `xiangqi-forge-design` Worker and either risk manual drift or unsynchronized production deployments.
* **Dedicated `*-rollback` GitHub environments for the charter (Option 4B).** Rejected as disproportionate for an internal Cloudflare Access-protected design site; HTTP + SHA-256 verification catches broken deployments immediately and manual rollback remains available in Cloudflare.

## 3. Revision condition

Reopen if the compiled design system needs server-side/no-JS rendering, if GitHub Actions requirements warrant automated rollback environments for `design-alpha`/`design`, or if a native React Native consumer requires splitting web-only primitives out of `@xiangqi-forge/ui`.

## 4. What this decision does not settle

* Visual redesign of existing game screens in `src/` to close the divergences tracked in `parity-registry.ts`.
* Moving the main web application from `src/` into `apps/web/` (`C-15` in the multi-platform roadmap).
* Manual Cloudflare Zero Trust and GitHub `design-alpha` environment provisioning before Lot 6.

## 5. References

* [`ADR-026`](./ADR-026-visual-design-reference.md): validated visual direction (§1 preserved).
* [`ADR-027`](./ADR-027-component-library-home.md): component library home (§4 reopening criterion satisfied).
* [`ADR-028`](./ADR-028-design-system-online-publication.md): online publication on `design.xiangqiforge.com`.
* [`plan-design-system-spa.md`](../roadmap/archive/plan-design-system-spa.md): ordered 8-lot execution plan.
