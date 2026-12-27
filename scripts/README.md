# Build, CI & Tooling Scripts - Xiangqi Forge

This folder groups development service, offline maintenance, CI verification, and application screenshot scripts into dedicated subdirectories so that the **Fairy-Stockfish** WebAssembly compilation toolchain is never mixed with CI checks or Playwright tooling.

```text
scripts/
├── dev/               # Cross-platform background service for automatic dev-server startup
├── fairy-stockfish/   # Offline WSL/Linux Fairy-Stockfish WASM + NNUE build & GPLv3 source archive
├── ci/                # CI checks, Bun coverage summary & post-deployment live verifier
├── screenshots/       # Playwright screenshots of the real UI across Desktop, Mobile Chrome & Mobile Safari
└── benchmarks/        # Manual before/after payload & render-cost benchmarks (never run in CI)
```

> **Note:** None of the scripts in `scripts/fairy-stockfish/`, `scripts/screenshots/` or `scripts/benchmarks/` run during regular application development (`bun run dev`) or production builds (`bun run build`); precompiled WASM binaries are already served from [`public/engine/`](../public/engine).

---

## Development server service

`bun run dev:service:install` installs a per-checkout background service (a `systemd` user
service on Linux when `systemctl` is available, or a detached background process with PID/log
files on Windows, macOS, and Linux without `systemd`);
`bun run dev:service:remove` stops and removes it. The VS Code folder-open task invokes
`bun scripts/dev/server.mjs start`. See the [development server instructions](../README.md#development-server)
for prerequisites, diagnostics, and recovery after repeated failures.

## Local proxy hosts

Vite already accepts its loopback hosts. To expose a development or preview server through
a deliberately allowed proxy or LAN hostname, set a comma-separated environment variable:

```bash
DEV_ALLOWED_HOSTS=".sandbox.example,dev.example.test" bun run dev -- --host 0.0.0.0
PREVIEW_ALLOWED_HOSTS=".sandbox.example,preview.example.test" bun run preview -- --host 0.0.0.0
```

The variables are optional. Empty entries and surrounding whitespace are ignored. Do not add
a sandbox wildcard to `vite.config.ts`: a local environment variable keeps the repository
allowlist empty and narrow by default.

---

## 1. `scripts/fairy-stockfish/` — Fairy-Stockfish WASM & GPLv3 Toolchain

| File | Inputs and prerequisites | Output and side effects |
| :--- | :--- | :--- |
| `build-wasm-nnue.sh` | Fairy-Stockfish checkout at `/opt/fairy-stockfish.wasm`, Emscripten SDK at `/opt/emsdk`, and Xiangqi NNUE weights at `/opt/nnue/xiangqi-c07e94a5c7cb.nnue` (WSL/Linux). | Runs `git checkout` on selected tracked build/source files in `/opt/fairy-stockfish.wasm/src`, embeds NNUE weights, applies Clang/Emscripten compatibility patches, and compiles `stockfish.js`, `stockfish.wasm`, and `stockfish.worker.js`. |
| `patch-stockfish-js.py` | Generated `/opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js`; no CLI flags. | Inserts `custom` message routing into that generated JavaScript file in place. |
| `test-engine.cjs` | Node.js and the generated `stockfish.js` at `/opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js`. | Starts the generated WASM engine from the CLI, runs Xiangqi UCI + NNUE commands (`go depth 6`), and exits `0` upon `bestmove`. |
| `package-engine-source.sh` | Source checkout and NNUE weights under `/opt`, plus `git`, `tar`, and `7z` (WSL/Linux). | Replaces `/tmp/fairy-stockfish-xiangqi-src` and writes `public/engine/fairy-stockfish-nnue-src.zip` to comply with GNU GPLv3 source distribution requirements. |

### Recompilation Procedure under WSL2 (Ubuntu)

```bash
# 1. Prerequisites
sudo apt-get update && sudo apt-get install -y build-essential git python3 nodejs

# 2. Place neural network weights in /opt/nnue/ (e.g. xiangqi-c07e94a5c7cb.nnue)
# 3. Activate Emscripten SDK
source /opt/emsdk/emsdk_env.sh

# 4. Clone Fairy-Stockfish if not already present
git clone https://github.com/fairy-stockfish/Fairy-Stockfish.git /opt/fairy-stockfish.wasm

# 5. Compile, patch, and smoke-test
bash scripts/fairy-stockfish/build-wasm-nnue.sh
python3 scripts/fairy-stockfish/patch-stockfish-js.py
node scripts/fairy-stockfish/test-engine.cjs

# 6. Copy new artifacts to public/engine/
cp /opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.wasm public/engine/stockfish-nnue.wasm
cp /opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js public/engine/stockfish-nnue.js
```

---

## 2. `scripts/ci/` — CI Verification & Quality Scripts

| File | Command | Purpose |
| :--- | :--- | :--- |
| `verify-deployment.ts` | `bun scripts/ci/verify-deployment.ts --url https://… [--profile app\|design] [--dist dist \| --index-sha256 HASH]` | Post-deploy HTTP verifier run by `verify-alpha`, `verify-beta`, `verify-production`, `verify-design-alpha`, and `verify-design-production`: checks status `200`, `id="root"`, SHA-256 of served `index.html`, `/assets/…`, host redirect safety, and Cloudflare Access status; profile `app` (default) also enforces COOP/COEP headers and engine WASM files, while profile `design` skips engine-only checks. |
| `generate-coverage-summary.mjs` (+ `.d.mts`) | `bun run coverage:summary` | Reads `coverage/lcov.info` from `bun test`, appends a Markdown coverage table to `$GITHUB_STEP_SUMMARY`, and enforces the global `lines`/`functions` floors (see `TD-002` in `docs/reference/dette-technique.md`). Covered by `src/tests/generate-coverage-summary.test.ts`. |
| `check-jsx-literals.mjs` | `bun run check:jsx-literals` | Informative scan listing JSX text nodes that look like human copy outside `t()`. Always exits `0` (findings require human review). |

---

## 3. `scripts/screenshots/` — Playwright Screenshot Capture

| File | Command | Purpose |
| :--- | :--- | :--- |
| `generate-screenshots.mjs` | `bun run screenshots:generate` (or `node scripts/screenshots/generate-screenshots.mjs [--profile desktop\|mobile-chrome\|mobile-safari] [--port 4179]`) | Serves the production build (`dist/`, building it automatically if missing) via `vite preview` and drives Playwright (`chromium` + `webkit`) across light and dark themes to populate [`docs/screenshots/desktop/`](../docs/screenshots), [`docs/screenshots/mobile-chrome/`](../docs/screenshots) and [`docs/screenshots/mobile-safari/`](../docs/screenshots). The PNGs are **not versioned** (`docs/screenshots/.gitignore`); only the folder's `README.md` is. Never touches that `README.md`. |

## 4. `scripts/benchmarks/` — Before/After Performance Benchmarks

| File | Command | Purpose |
| :--- | :--- | :--- |
| `compare.sh [ref]` | `scripts/benchmarks/compare.sh [ref]` | Builds a baseline ref (default `main`) in a temporary worktree plus the current tree, then diffs bundle payloads and render costs. Manual only; never runs in CI. |
| `bundle-compare.py` | `python3 scripts/benchmarks/bundle-compare.py <baseline-dist> <current-dist>` | Eager vs lazy JS payload (plus the `JS total` those two add up to), CSS and logo comparison between two `dist/` builds. |
| `render-bench.test.tsx` | `bun test ... scripts/benchmarks/render-bench.test.tsx` | Happy-dom React re-render micro-benchmarks (board tick/mount, move history). See the folder `README.md`. |
| `load-bench.mjs` | `node scripts/benchmarks/load-bench.mjs [--url <origin>] [--runs <n>] [--json <path>]` | Real-browser (Playwright/Chromium) load timings: FCP/LCP/CLS/long tasks/resources, cold-cache medians per profile. Local manual tool; needs `bunx playwright install chromium` once. |

