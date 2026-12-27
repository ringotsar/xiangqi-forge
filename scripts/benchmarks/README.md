# Performance Benchmarks — Xiangqi Forge

Manual, before/after benchmarks used to verify that a performance change
actually helps (and by how much). Nothing here runs in CI or during
`bun run dev` / `bun run build`; these are deliberate, on-demand measurements.

| File | Purpose |
| :--- | :--- |
| `compare.sh [ref]` | Full protocol: builds a baseline git ref (default `main`) in a temporary worktree and the current tree, then prints bundle payload diffs and render-cost benches for both. |
| `bundle-compare.py <baseline-dist> <current-dist>` | Compares eager (startup) vs lazy JS payloads, CSS and `logo_circle.svg` between two `dist/` builds, raw and gzip-9 bytes. Stdlib-only Python 3. |
| `render-bench.test.tsx` | Happy-dom micro-benchmarks of React re-render costs (board clock tick, board mount, move-history updates). Prints `BENCH ...` median timings. |
| `load-bench.mjs` | Real-browser (Playwright/Chromium) load timings: FCP, LCP, CLS, long tasks, navigation milestones, resource totals — cold-cache medians per profile (desktop, mobile Slow-4G/CPU x4). |

## Run everything

```bash
scripts/benchmarks/compare.sh            # current tree vs main
scripts/benchmarks/compare.sh 41ee077b   # current tree vs a pinned commit
```

`compare.sh` rebuilds `dist/` in the current tree, so restart a running
`vite preview` afterwards if you want it on the freshest build. The baseline
worktree is always removed on exit.

> **Security note:** `compare.sh` runs `bunx vite build` inside the baseline
> worktree, which executes that ref's `vite.config.ts`. Only compare trusted
> Git refs.

## Run the pieces separately

```bash
# Render costs, current tree only
bun test --isolate=global --environment=happy-dom \
  --preload ./src/tests/setup.ts scripts/benchmarks/render-bench.test.tsx

# Payload of an existing build vs another dist/
python3 scripts/benchmarks/bundle-compare.py /path/to/baseline-dist ./dist
```

## Load benchmarks (real browser)

`load-bench.mjs` drives headless Chromium via Playwright and reports what
happy-dom cannot: FCP, LCP, CLS, long tasks, navigation milestones and
resource totals, cold-cache, over several runs per profile (desktop, and a
mobile viewport with Slow-4G + CPU x4 applied via CDP). Local manual tool
only — intentionally not wired into CI.

```bash
bunx playwright install chromium   # once, on a machine with network access
bunx vite build                    # fresh dist/ to serve
node scripts/benchmarks/load-bench.mjs --runs 5 --json load-results.json
node scripts/benchmarks/load-bench.mjs --url http://localhost:4173 --profile mobile
```

Run with `--help` for all flags. Caveats: throttling is applied via CDP, not
Lighthouse-simulated; the built-in `dist/` server mirrors the app's COOP/COEP
isolation headers but serves files uncompressed, so point `--url` at a gzip/br
origin for production-like transfer sizes; Chromium
must be downloadable, so this cannot run in network-restricted sandboxes.
Compare medians before/after under identical conditions.

## How to read the numbers

- **Payload rows are exact**: bytes actually transferred at startup (eager =
  entry chunk + its static imports + `modulepreload`s) vs on demand (lazy).
  A chunk split out of the entry does not by itself save startup bytes if it
  stays eager — always check the eager total, not a single chunk.
- **The `JS total` row is the bill**: a split that moves bytes from eager to
  lazy leaves the total unchanged only if nothing else moves, and gzip is
  computed per chunk, so splitting adds compression overhead. A change that
  improves every eager row while `JS total, gzip-9` grows has bought cache
  granularity across deploys, not first-visit bytes — say so, and look at
  `logo_circle.svg, gzip-9`, which is often the largest real transfer win.
- **The eager/lazy split is heuristic**: `bundle-compare.py` recovers static
  import edges by regex over minified output, so a string literal that looks
  like `from "./x.js"` could misclassify a lazy chunk as eager. Dynamic imports
  are never matched. Treat the split as a measurement aid, not a proof.
- **BENCH rows are medians in ms** from happy-dom: useful only as
  before/after ratios on the same machine. Happy-dom has no layout engine,
  so these are React CPU costs, not browser frame times. For user-perceived
  metrics (FCP/LCP/INP), use a real browser (the load bench above, Lighthouse, or Playwright specs
  under `e2e/`).
- **Sandbox notes**: numbers drift with machine load — run twice and compare
  medians. In network-restricted sandboxes Chromium may not be downloadable,
  which is why the render bench uses happy-dom; `load-bench.mjs` covers real-browser paint metrics where Chromium is available.

## Adding a scenario

Add it to `render-bench.test.tsx` (fresh element per render, warm-up
iterations excluded, report medians), then re-run `compare.sh`. Keep labels
stable (`BENCH <slug> median=...`) so outputs stay greppable and comparable
across runs.
