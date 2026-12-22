# ADR-027 — Component library home (`ui-primitives`) and conventions

**Status:** ↩️ Option A superseded by [`ADR-030`](./ADR-030-design-system-compiled-app.md) (reopens Option B: `@xiangqi-forge/ui`)
**Date:** 2026-12-02
**Related:** [`ADR-026`](./ADR-026-visual-design-reference.md) (visual design governance), [`AGENTS.md`](../../AGENTS.md) §2, §4, §8, [`plan-bibliotheque-composants.md`](../roadmap/archive/plan-bibliotheque-composants.md)

## 1. Context

The application already has semantic design tokens (`@xiangqi-forge/design` + `src/index.css`), an interactive visual specification (`docs/reference/design-system.html`), and a shared dialog primitive (`ModalShell` in `src/modules/ui-primitives/`). However, ~90% of the remaining UI primitives (buttons, tooltips, switches, form fields, alerts, badges) are duplicated or ad hoc across `src/modules/`.

## 2. Decision

**Option A is retained:** extend `src/modules/ui-primitives/` as the home of the application's reusable React component library.

| Option | Scope | Pros | Cons | Decision |
|---|---|---|---|---|
| A — Extend `src/modules/ui-primitives` | Library lives in the app alongside `ModalShell` and `player-colors.ts` | Boundaries already tested; zero packaging ceremony; incremental delivery; moving to a package later is a file move | Not publishable or versioned; private to the app | **Accepted** |
| B — New workspace package `@xiangqi-forge/ui` | Workspace React package consuming `@xiangqi-forge/design` | True reusable library, stronger boundary | `AGENTS.md` §4 restricts `packages/*` to pure TS without React/DOM; heavy config | **Deferred** (reopen only if a second consumer appears) |
| C — Storybook / shadcn / external lib | External catalog + generated components | Turnkey catalog | Violates `AGENTS.md` §2 (no new runtime dependencies); duplicates the existing interactive design system | **Rejected** |

## 3. Conventions

1. **Leaf module:** `src/modules/ui-primitives` may only import React, `@xiangqi-forge/design`, and its own siblings — never any application module (`src/tests/module-boundaries.test.ts`).
2. **Design tokens:** consume semantic classes or `@xiangqi-forge/design` tokens; no literal hex/`rgb(a)` colors outside tokens.
3. **Focus:** systematic `focus-visible` ring on every interactive primitive using the shared `--color-focus-ring` token.
4. **Pure UI:** no application state, no `fetch`, no business logic inside a primitive.
5. **Explicit APIs:** exported TypeScript `interface`s, TSDoc comments, named exports re-exported via `src/modules/ui-primitives/index.ts`.
6. **No new runtime dependencies:** class composition uses template literals (`AGENTS.md` §2); relative imports only.

## 4. Reopening Option B

Option B (`@xiangqi-forge/ui`) is reopened if and only if a second React consumer appears (e.g. showcase site, playground, or native shell). Moving from A to B is a `git mv` + barrel export without rewriting components.
