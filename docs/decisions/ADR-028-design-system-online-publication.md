# Decision ADR-028 — Publish the interactive design reference on design.xiangqiforge.com behind Access

**Date**: 2026-12-04 · **Status**: ↩️ Static preparation and separate manual workflow superseded by [`ADR-030`](./ADR-030-design-system-compiled-app.md) (subdomain and Cloudflare Access retained) ·
**Supersedes**: [`ADR-026`](./ADR-026-visual-design-reference.md) (§2 local-only access choice).

## 1. Decision

Publish the interactive design reference (`docs/reference/design-system.html`, migrated to `apps/design-system/` by [`ADR-030`](./ADR-030-design-system-compiled-app.md))
online at `https://design.xiangqiforge.com` through a dedicated third Cloudflare Worker
(`xiangqi-forge-design` in `wrangler.design.json`), protected by
Cloudflare Access using the shared policy library used by `developers.xiangqiforge.com`.
`docs/reference/design-system.html` remains the historical source of truth; the
published `design-dist/` directory is a generated, non-versioned output prepared for standalone
serving (`index.html`, `design-system-rules.js`, copied `public/` assets, and repository links
rewritten to GitHub) and deployed independently of the application's CI/CD and promotion workflows
(`.github/workflows/ci.yml` and `.github/workflows/promote.yml`). The visual design choices recorded
in [`ADR-026`](./ADR-026-visual-design-reference.md) §1 remain accepted and unchanged.

## 2. What was rejected, and why

* **Keeping local-only access (`ADR-026` §2).** Rejected because the design reference could not be
  shared with an external contributor or reviewed outside a local clone without sending repository
  files.
* **Serving the design reference only under `/design` on `xiangqi-forge-docs` (Option B of issue #171).**
  Rejected because it uses a path (`developers.xiangqiforge.com/design`) rather than the requested
  `design.xiangqiforge.com` subdomain and couples design-reference releases to every documentation
  deployment, even though `developers.xiangqiforge.com/reference/design-system.html` already includes
  a copy inside the developer documentation site.
* **Bundling the design reference into the main application Worker (`dist/`, Option C of issue #171).**
  Rejected because it would alter the public application build (`dist/`), increase its payload, and
  couple design-system publication to application releases.
* **Raw two-file copy into `design-dist/` without asset/link preparation.** Rejected because
  `design-system.html` references `../../public/logo_circle.svg`,
  `../../public/images/home-backdrop/*.webp`, and repository files (`../../src/...`), which would
  404 online, and because serving `index.html` lets `https://design.xiangqiforge.com/` load directly
  at `/`.

## 3. Revision condition

Reopen if maintaining a third Worker and its separate Cloudflare Access application proves redundant
with `developers.xiangqiforge.com/reference/design-system.html`, or if the design charter split
([#216](https://github.com/ringotsar/xiangqi-forge/issues/216)) replaces the static HTML reference
with a multi-page application requiring a different build pipeline.

## 4. What this decision does not settle

* Splitting or generating the monolithic design reference (`#216`) and the remaining visual
  alignment work items in epic `#206`.
* Manual Cloudflare Zero Trust and GitHub `design` environment provisioning, owned by
  [`cloudflare-deployment.md`](../reference/cloudflare-deployment.md).

## 5. References

* [`ADR-026`](./ADR-026-visual-design-reference.md): prior decision retaining local-only access (§2)
  and validated visual direction (§1, preserved).
* Issue #171 (« Charte graphique sur design.xiangqiforge.com derrière Access ») and epic #206.
* [`cloudflare-deployment.md`](../reference/cloudflare-deployment.md): Cloudflare Access shared
  policy setup and Worker deployment guide.
