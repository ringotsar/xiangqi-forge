# Xiangqi Forge (象棋分析器)

[![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-38bdf8?logo=tailwindcss&logoColor=black)](https://tailwindcss.com/)
[![Playwright](https://img.shields.io/badge/Playwright-45ba4b?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Zod](https://img.shields.io/badge/Zod-3068b7?logo=zod&logoColor=white)](https://zod.dev/)
[![Bun](https://img.shields.io/badge/Bun-fbf0df?logo=bun&logoColor=black)](https://bun.sh/)

**Xiangqi Forge** is a high-performance web platform for analyzing, studying, and replaying Chinese Chess (**Xiangqi** / 象棋) games. Powered by an in-browser **Fairy-Stockfish NNUE** engine compiled to WebAssembly (WASM), it provides grandmaster-level evaluation, interactive board visualizations, PGN/WXF importing, and a curated library of historical games—with the board, the engine and the analysis running entirely in your browser.

---

## 📌 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Development Server](#development-server)
  - [Production Build](#production-build)
  - [Local Quality Checks](#local-quality-checks)
  - [Running Tests](#running-tests)
- [Configuration & Settings](#configuration--settings)
- [Xiangqi Rules & Piece Guide](#xiangqi-rules--piece-guide)
- [Historical Games Database](#historical-games-database)
- [Internationalization (i18n)](#internationalization-i18n)
- [License](#license)
- [Contributing](#contributing)

---

## 🌟 Overview

Xiangqi (象棋, Chinese Chess) is one of the most popular strategy board games in the world, with over a millennium of history. It is played on a 9×10 grid intersected by a central **River** (*Chū Hé / Hàn Jiè*) and restricted **Palaces** for the General and Advisors.

**Xiangqi Forge** bridges traditional gameplay with modern computational chess analysis. Whether you are a master reviewing your match PGNs or an international enthusiast learning the game through westernized piece styles, Xiangqi Forge delivers real-time engine evals, multi-variation calculation, move animations, and deep historical context right in your browser.

---

## ✨ Key Features

### ⚡ Client-Side Fairy-Stockfish NNUE Engine
- **WebAssembly & Web Worker**: Runs the state-of-the-art `fairy-stockfish-nnue.wasm` in an isolated Web Worker thread, keeping the user interface smooth and responsive.
- **Deep Evaluation**: Real-time evaluation score in centipawns ($cp$) or mate countdown ($M$), current depth, search nodes, and speed (kNodes/s).
- **MultiPV Support**: Calculate and display up to 5 concurrent principal variations.
- **Principal Variation (PV) Arrows**: Visual vector overlay on the board showing the engine's suggested best moves.
- **Adjustable Parameters**: Customize calculation depth, search time, CPU threads, and transposition hash size (up to 2048 MB).
- **Fallback Evaluator**: Built-in heuristic static evaluator for immediate analysis or low-spec fallback.

### ⏱️ Time Controls & Time Forfeits
- **Fischer presets**: Bullet **1 min + 1 s**, Blitz **3 min + 2 s**, Rapid **10 min + 5 s**, Classical **20 min + 5 s**, Tournament **45 min + 10 s**.
- **Custom control**: 1 second to 180 minutes per player, with a 0–600 second increment credited after each legal move.
- **Live modes**: Separate Red/Black clocks in PvE, the Laboratory, local PvP and AI vs AI. Red's clock starts immediately when a new match launches; analysis is untimed.
- **Deadline-based accounting**: Background tabs and delayed timer callbacks do not pause the game. A move at or after zero is rejected, even if its increment would otherwise add time.
- **Timeout handling**: Stop both clocks, cancel pending AI moves, declare the opposing camp the winner, and export the result, termination and standard PGN `TimeControl` tag.
- **Next-game settings**: Changing the selected cadence never changes an ongoing match. Restart to apply it. Undo restores the corresponding clock snapshot; completed games cannot be revived by undo.

### ♟️ Complete Xiangqi Rules Engine
- **Full 9×10 Board Representation**: Accurate coordinate systems, FEN serialization, and UCI move generation.
- **Strict Legality Validation**:
  - Palace boundaries for Generals (帅/将) and Advisors (仕/士).
  - River crossing limitations for Elephants (相/象).
  - Obstacle detection: **Horse leg** blockades (*Mǎ Tuǐ*) and **Elephant eye** blockades (*Xiàng Yǎn*).
  - Cannon jumping mechanics (requires exactly one screen/intervening piece to capture).
  - **Flying Generals Rule**: Prohibits Generals from directly facing each other along an unobstructed open column.
  - Check (*Jiāng*) and checkmate detection.

### 🎨 Flexible Board & Piece Theming
- **Board Themes**: Built-in boards, from the traditional (*Classic Wood*, *Natural Bamboo*, *Ink & Parchment*) to the contemporary (*Modern Marble*, *Slate Minimalist*). *`src/modules/board-ui/themes.ts` is the only list* — this README deliberately does not enumerate them, because an enumeration here has already drifted from the code once.
- **Piece Representation Modes**:
  - **Traditional Calligraphy** (繁體): Distinct traditional characters for Red (帥, 仕, 相, 俥, 傌, 炮, 兵) and Black (將, 士, 象, 車, 馬, 砲, 卒).
  - **Simplified Carved** (简体): Clear modern simplified characters.
  - **Western Chess Icons**: Specially designed for western chess players, mapping Xiangqi pieces to King, Advisor, Bishop, Knight, Rook, Cannon, and Pawn symbols.
- **Dark & Light Mode**: Instant switching with system preference detection and `localStorage` persistence.

### 📊 Game Analysis & Navigation
- **Laboratory**: Play against an opponent whose search settings you set yourself, and switch each analysis aid on or off (evaluation bar, best-move arrow, evaluation graph, engine banner).
- **Dynamic Evaluation Bar**: Vertical real-time gauge displaying the positional advantage of Red vs. Black.
- **Chronological Evaluation Graph**: Interactive sparkline of the entire match; click any turn to instantly jump to that position.
- **Interactive Move History Table**: Detailed ply-by-ply move record with turn indicators and auto-scrolling.
- **Smooth Piece Animations**: Fluid transitions with jump detection (animations automatically bypass on multi-ply jumps).
- **Replay Controls**: First, Previous, Auto Play/Pause (1.2s cadence), Next, Last, and Flip Board (Red or Black perspective).
- **Interactive Play**: Click and make hypothetical moves on the board to explore variations.

### 📜 PGN & FEN Support
- **Full PGN Parser**: Imports standard Xiangqi PGN notations with metadata (`[Event]`, `[Site]`, `[Red]`, `[Black]`, `[Result]`, `[FEN]`).
- **NAG & Annotations**: Handles comments, Numeric Annotation Glyphs (NAGs), and custom starting FEN positions.

### 📚 Curated Historical Games Library
- Includes classical endgame enigmas such as the 1808 Qing Dynasty masterpiece **《七星聚会》 (The Gathering of Seven Stars)** from the *Baihuan Qipu*, legendary master clashes (e.g., Wang Tianyi vs. Zheng Weitong), and instructional studies with complete historical context and annotations.

### 🌐 Multi-Language (i18n)
- Built-in multi-language support across all 8 supported languages: **Français** (French), **English**, **Deutsch** (German), **Español** (Spanish), **Русский** (Russian), **简体中文** (Simplified Chinese), **繁體中文** (Traditional Chinese), and **Tiếng Việt** (Vietnamese) with extensible typed translation dictionaries. On a first visit the interface follows the language the browser declares; when that names none of the eight, it falls back to **English**. An explicit choice always wins and is remembered. Only the language in use is downloaded: the other seven dictionaries are fetched when they are chosen, prefetched while the visitor is still browsing the list, so switching language never blanks the screen.

---

## 🏗️ Architecture & Tech Stack

```
xiangqi-forge/
├── packages/
│   ├── core/src/              # `@xiangqi-forge/core` — pure, DOM-free domain layer
│   │   ├── xiangqi-core/      # Rules, board logic & FEN
│   │   ├── engine/            # UCI engine wrapper, settings schema, safe URLs
│   │   ├── pgn-parser/        # PGN tokenizer, move tree, NAG parser
│   │   ├── pgn-export/        # PGN serializer & download helpers
│   │   ├── game-mode/         # Free play / vs-AI / review mode switching
│   │   ├── solo-game/         # Bot presets, difficulties, game-over logic
│   │   ├── time-control/      # Clocks, time controls & forfeits
│   │   ├── game-review/       # Move classification & accuracy scoring
│   │   ├── game-database/     # Historical game data & adapters
│   │   └── i18n/              # Typed translation dictionaries
│   └── design/src/            # `@xiangqi-forge/design` — pure, DOM-free visual tokens & themes
├── src/
│   ├── modules/               # React layer over the core package
│   │   ├── board-ui/          # SVG board, pieces, eval bar, modals, themes
│   │   ├── solo-game/         # Solo game panel & game-over modal
│   │   ├── preferences/       # Preference registry (the single owner of storage keys)
│   │   ├── audio/             # Procedural Web Audio sound effects
│   │   ├── i18n/              # Language provider, flags, core re-exports
│   │   ├── theme/             # Dark/light mode & custom palette contexts
│   │   └── keyboard/          # Keyboard shortcuts
│   └── tests/                 # Bun test suites (unit & integration tests)
├── e2e/                        # Playwright specs + Page Object
└── public/
    └── engine/                # Fairy-Stockfish WASM (HCE + NNUE) & Web Worker scripts
```

The rule behind these two trees: **a module that does not touch the DOM belongs in
`packages/core/src`** and is unit-testable under Node; anything that renders, plays audio or
listens to the window belongs in `src/modules`. Some domains exist on both sides on purpose —
`xiangqi-core`, `engine`, `game-mode` have their logic in the core package and their wiring in
`src/modules`. The tree below lists the actual folders.

- **Frontend Core**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (Strict mode: `strict: true`, `exactOptionalPropertyTypes: true`, `noUnusedLocals`/`noUnusedParameters`)
- **Build Tool**: [Vite 8](https://vitejs.dev/) with lightning-fast HMR and ESM bundling
- **CSS & UI**: [Tailwind CSS](https://tailwindcss.com/) + [Lucide React](https://lucide.dev/) icons
- **Schema Validation**: [Zod](https://zod.dev/) for validating engine parameters and application configs
- **Testing**: [Bun test](https://bun.com/docs/cli/test) (unit & integration) & [Playwright](https://playwright.dev/) (E2E)
- **Chess Engine**: [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) compiled to WebAssembly with NNUE neural network support

---

## 📁 Project Structure

```bash
xiangqi-forge/
├── index.html                     # Application HTML entry point & theme pre-loader
├── package.json                   # Bun workspaces root (`packages/*`, `apps/*`) & scripts
├── packages/
│   ├── core/                      # `@xiangqi-forge/core` — pure, DOM-free TypeScript domain modules
│   │   └── src/                   # xiangqi-core, pgn-parser, pgn-export, time-control, i18n,
│   │                              # engine, solo-game, game-mode, game-review, game-database, utils
│   ├── design/                    # `@xiangqi-forge/design` — pure, DOM-free visual tokens & themes
│   │   └── src/                   # themes, theme-presets, theme-types, overlay-tokens, ui-tokens, contrast
│   └── ui/                        # `@xiangqi-forge/ui` — shared web React primitives & styles.css
│       └── src/                   # Button, IconButton, ModalShell, SegmentedControl, Select, Tooltip, Switch, Field, Alert, Badge
├── apps/
│   └── design-system/             # `@xiangqi-forge/design-system` — compiled React/Vite design system SPA
├── tsconfig.json                  # Strict TypeScript configuration (web + `@xiangqi-forge/core/*` & `@xiangqi-forge/design` paths)
├── vite.config.ts                 # Vite bundler configuration
├── wrangler.json                  # Cloudflare Workers static assets config (COOP/COEP via public/_headers)
├── docs/                          # Architecture, analyses, roadmaps & test plans
├── public/
│   ├── favicon.png                # App icon
│   └── engine/
│       ├── engine-worker.js       # Web Worker UCI bridge (?engine=hce|nnue)
│       ├── stockfish-hce.js       # Emscripten glue script (HCE build, 1.6 MB)
│       ├── stockfish-hce.wasm     # Compiled Fairy-Stockfish WebAssembly binary (HCE)
│       ├── stockfish-hce.worker.js # Stockfish pthread worker (HCE build)
│       ├── stockfish-nnue.js      # Emscripten glue script (NNUE build, ~13 MB)
│       └── stockfish-nnue.wasm    # Compiled Fairy-Stockfish WebAssembly binary (NNUE)
└── src/
    ├── App.tsx                    # Main application layout and state coordinator
    ├── main.tsx                   # React root entry point
    ├── index.css                  # Global styles and Tailwind directives
    ├── modules/                   # React layer (browser APIs, JSX, Tailwind) over the core package
    │   ├── audio/                 # Procedural Web Audio sound effects
    │   ├── board-ui/              # SVG Board, PieceView, EvaluationBar, Modals, Themes
    │   ├── engine/                # EngineService wiring, fallback evaluator
    │   ├── game-database/         # Memorable games data, categories, metadata
    │   ├── game-mode/             # Mode switching & interrupt modal
    │   ├── game-review/           # Move classification and accuracy report
    │   ├── i18n/                  # LanguageContext, flags + `@xiangqi-forge/core/i18n` re-exports
    │   ├── keyboard/              # Keyboard shortcuts
    │   ├── pgn-export/            # PGN download hook
    │   ├── preferences/           # Preference registry: the only owner of `localStorage` keys
    │   ├── solo-game/             # Solo game panel & game-over modal
    │   ├── theme/                 # DarkModeToggle, ThemeContext
    │   └── time-control/          # Clock state and time controls
    └── tests/                     # Bun test suites covering all modules
```

---

## 🚀 Getting Started

### Prerequisites

CI uses [Bun](https://bun.sh/) 1.5.0 for dependencies and [Node.js](https://nodejs.org/) 22 LTS
(22.13 or later) for development tools. See `package.json` for other supported Node majors.
Use Bun to preserve the committed `bun.lock`. Bun 1.5 or later is **required** for the quality
gates and the build: `typecheck`, `lint`, `format` and `build` run Bun's native tools
(`bun check`, `bun lint`, `bun fmt`) and fail without it. `install`, `dev`, `preview` and `test`
still run with npm.

### Installation

Clone the repository and install the dependencies:

```bash
git clone https://github.com/ringotsar/xiangqi-forge.git
cd xiangqi-forge

# With Bun (recommended)
bun install

# Or with npm
npm install
```

In an additional Git worktree, run `bun install --frozen-lockfile --prefer-offline` to reuse
Bun's global package cache without altering `bun.lock`. Do not share `node_modules/` across
worktrees with a symlink or junction: local `workspace:*` links (`@xiangqi-forge/core`,
`@xiangqi-forge/design`) must point to the current worktree. To override the cache location
globally, set the `BUN_INSTALL_CACHE_DIR` environment variable instead of adding a
machine-specific path to `bunfig.toml`.

### Development Server

Start the local Vite development server:

```bash
# With Bun
bun run dev

# Or with npm
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

With Bun installed, VS Code can start the server automatically without keeping a terminal open.
Install the per-checkout service once:

```bash
bun run dev:service:install
```

Allow automatic folder tasks when VS Code asks, then open the repository in VS Code.

- **Linux (with user `systemd`)**: installs a user unit (`xiangqi-forge-dev-*`) that stays running
  after the terminal or VS Code closes and restarts after failures, subject to systemd's default
  start limit. If repeated failures stop it, inspect
  `systemctl --user status 'xiangqi-forge-dev-*'` and
  `journalctl --user -u 'xiangqi-forge-dev-*' -n 50 --no-pager`, fix the cause, then run
  `systemctl --user reset-failed 'xiangqi-forge-dev-*'` and `bun scripts/dev/server.mjs start`.
- **Windows, macOS, and Linux without `systemd`**: starts `bun run dev` as a detached
  background process and records its PID and log file in the user's local application data / config
  directory (`%LOCALAPPDATA%\xiangqi-forge\dev-service` on Windows,
  `~/Library/Application Support/xiangqi-forge/dev-service` on macOS, or
  `~/.config/xiangqi-forge/dev-service` on Linux). When `XDG_CONFIG_HOME` is set, it takes
  precedence on every platform and files are stored under
  `$XDG_CONFIG_HOME/xiangqi-forge/dev-service`.

The detached backend verifies the process identity before stopping it and preserves its tracking
files if it cannot confirm termination. Every portable command (`install`, `start`, `remove`) also
verifies its **own** process identity before taking the service lock and refuses to run when that
lookup fails: an owner record without a verifiable identity cannot be distinguished from a reused
PID, so failing closed is what stops another command from stealing a live lock (on Windows this
lookup costs one PowerShell invocation per command). The primary service `.lock` directory left by
crashed or interrupted commands is reclaimed automatically once the owner process is confirmed
dead, or after a short grace period when its `owner.json` is empty, corrupt, or missing a process
identity — the same grace period applies whether or not the recorded PID is the calling process.
The `.control.lock` serializes primary-lock acquisition, recovery, and release; it is deliberately
**not** reclaimed automatically because there is no independent atomic primitive to safely
arbitrate recovery of that lock. If a command times out on `.control.lock`, first confirm that no
service-management command is still running, then remove that `.control.lock` directory manually;
its `owner.json` records the PID, available process identity, and ownership token for diagnosis.
Lock waits default to 15 seconds and can be changed with `XIANGQI_DEV_SERVICE_LOCK_TIMEOUT_MS`,
which must be a positive integer number of milliseconds — an invalid value fails the command
instead of silently falling back to the default. Older PID-only tracking files cannot be verified:
inspect the process before stopping it and removing its PID file manually. Do not delete tracking
files while the server is still running.

Vite prints its actual address in the logs if port 5173 is already in use. Remove the service and
stop any running process with `bun run dev:service:remove`.

### Production Build

Compile TypeScript and build the optimized production assets:

```bash
bun run build
```

> The build starts with `bun check` (four TypeScript projects), so Bun is required —
> `npm run build` fails without it.

To preview the built app locally:

```bash
# With Bun
bun run preview

# Or with npm
npm run preview
```

### Deployment

Cloudflare Workers serves three independent environments: Alpha at
`alpha.xiangqiforge.com`, Beta at `beta.xiangqiforge.com`, and Production at
`xiangqiforge.com`. A successful push to `main` builds and publishes Alpha;
Beta receives a selected Alpha build through manual promotion; Production requires
a successfully verified Beta promotion of that same build.
See the [setup and release guide](./docs/reference/cloudflare-deployment.md).

> **Building or running from an archive without `.git`** (or with git unavailable) is
> supported: the dev server prints a `[vite] Git metadata unavailable` warning and starts
> normally, with the commit badge in the dev footer simply left empty. This does not
> affect production builds, which never call git.
>
> The package declares `packageManager: bun@1.5.0`.
> Production assets are served with `Cross-Origin-Opener-Policy: same-origin` and
> `Cross-Origin-Embedder-Policy: require-corp` (required for the threaded WASM engine) —
> set both by `public/_headers` on Cloudflare and by `vite.config.ts` for `dev`/`preview`.

### Local Quality Checks

```bash
bun run lint           # Bun lint (bunfig.toml): TypeScript, React Hooks, and max-lines
bun run format         # Bun fmt: write formatted files (.prettierrc.json)
bun run format:check   # Bun fmt: check only, as in CI
bun run lint:workflows # Requires actionlint on PATH
```

Use [actionlint 1.7.12](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) to match CI.
Formatting and linting use Bun's built-in `bun fmt` and `bun lint` (configured via
`.prettierrc.json` and `bunfig.toml`; the 223-line limit on `AGENTS.md` is enforced by
`src/tests/agents-line-limit.test.ts`). VS Code still recommends the Prettier extension and formats
supported files on save once installed (configured in `.vscode/settings.json`).
To avoid CI failures, run `bun run format` (or enable format-on-save in your editor) before pushing your commits.
Keep the vendored `public/engine/` files and generated outputs out of formatting.
GitHub Actions runs the read-only checks in the existing `checks` job.

### Running Tests

Run the unit test suite using `bun test`:

```bash
# Run all tests once (requires Bun)
bun run test

# Run tests in watch mode (requires Bun)
bun run test:watch
```

> Use `bun run test` for the full parallel suite (skips `dev-service.test.ts`; run `bun run test:dev-service` when changing `scripts/dev/`).

The unit and integration suites verify:
- Move legality (palace constraints, horse legs, elephant blocks, cannons, flying generals)
- PGN parsing accuracy
- Board theme and piece styling permutations
- Engine UCI messaging, Zod settings validation, and fallback evaluation
- Multi-language translation integrity
- Historical game database structure and metadata

End-to-end tests use Playwright (Chromium) and start their own Vite server on port 5173:

```bash
# One-time browser download
bunx playwright install chromium

# Run the Playwright E2E specs
bun run test:e2e      # or: npm run test:e2e
bun run test:e2e:ui   # interactive UI mode
```

E2E specs live in `e2e/` and drive the app through the `e2e/pages/XiangqiPage.ts` Page Object —
update that class when a `data-testid` changes. The Chromium UI project includes two axe scans
for automated WCAG 2.1 A/AA checks on the analysis board and engine settings dialog in light mode.
Run those on their own with `bun run test:e2e:chromium-ui e2e/accessibility.spec.ts`.
These scans do not replace manual accessibility testing, including keyboard navigation.

### Mobile & tablet

The web app is usable on desktop, Chrome Android and Safari iOS. Mobile specs run in two
Playwright projects (`mobile-chrome` = Pixel 7, `mobile-safari` = iPhone 14/WebKit) and cover
horizontal overflow at 320/360/375/390/430 px, the navigation drawer, modals, tap selection and
landscape rotation. The engine E2E suite remains desktop-Chromium only.

```bash
# One-time: Chromium for desktop/Android, WebKit for iOS
bunx playwright install chromium webkit

# Mobile projects only
bun run test:e2e:mobile
# or
bunx playwright test --project=mobile-chrome --project=mobile-safari
```

Supported browser baseline: Safari iOS 16.4+, Chrome Android 111+, desktop Chrome/Edge/Firefox
recent versions. The viewport keeps pinch-zoom enabled (`viewport-fit=cover`, no
`maximum-scale`), respects safe areas, and follows the system/theme colour in the status bar.

Manual real-device validation has one executable plan per Web target:

- [Web Android / Chrome](./docs/how-to/web-android-test-plan.md): Android navigation, touch,
  virtual keyboard, engine stability and a per-build execution log.
- [Web Safari / iPhone and iPad](./docs/how-to/web-safari-test-plan.md): safe areas, Safari
  bars, keyboard zoom, interrupted audio, memory and a separate per-build execution log.

The [shared mobile protocol](./docs/how-to/mobile-test-plan.md) holds the device matrix,
public test data, diagnostics and evidence rules. Plan revisions are separate from the tested
application version/SHA; every new build gets its own campaign. These documents contain no
claimed physical-device passes until actual results and evidence are recorded.

Visual comparisons are strict: missing references fail rather than being accepted automatically.
The manual [Web visual validation workflow](.github/workflows/visual-validation.yml) separates
`propose` (candidate images for review) from `compare` (reviewed references, no updates), records
the Linux/browser environment, and never commits or deploys. See the shared protocol, §8.1,
and the [local prevalidation report](./docs/how-to/g0-prevalidation-report.md) for current evidence.

**Touch target exception.** Every interactive control is at least 44×44 px on coarse pointers,
except board intersections. Their hit circles use `r = cellSize / 2`, so the 90 targets tile the
board without dead zones. On the narrowest supported phone (320 px, evaluation bar hidden) a cell
is about 27 px, above the 24 px WCAG 2.5.8 minimum; a 44 px target per intersection is impossible
without changing the board geometry or overlapping neighbours, and drag gestures compensate with
a 44 px finger lift.

---

## 🎛️ Configuration & Settings

Access the **Engine Settings** modal directly from the navbar to tune the analysis engine:

| Setting | Range / Options | Default | Description |
|---|---|---|---|
| **Engine Mode** | `fairy-hce`, `fairy-nnue`, `chessdb`, `custom-api` | `fairy-hce` | Unified 4-mode analysis source (see details below) |
| **MultiPV** | 1 to 5 lines | `1` | Number of concurrent alternative moves analyzed |
| **Search Depth** | 6 to 64 plies (`0` = unlimited) | `18` | Maximum calculation search depth |
| **Search Time** | 1 to 120s (`0` = infinite) | `4s` | Maximum calculation time per move |
| **Threads** | 1 to 16 cores | `2` | Number of Web Worker CPU threads (local modes) |
| **Hash Size** | 16 MB to 2048 MB | `64 MB` | Transposition table RAM allocation (local modes) |
| **Remote Endpoint** | Valid HTTP/HTTPS URL | `https://api...` | REST endpoint for custom external server mode |

---

### 🔌 The 4 Unified Analysis Modes

Xiangqi Forge offers 4 analysis modes catering to all needs for autonomy, computing power, and cloud access:

| # | Mode | Type | Size / Network | Description & Use Cases |
|---|---|---|:---:|---|
| **1** | **Fairy-Stockfish HCE**<br>`fairy-hce` | Local (WASM) | **1.6 MB** *(bundled)* | **Ultra-lightweight & Instant**: Built-in traditional algorithmic engine (Handcrafted Evaluation). Zero connection required, 100% offline and private, battery efficient. |
| **2** | **Fairy-Stockfish NNUE**<br>`fairy-nnue` | Local (WASM + Network) | **~12 MB** *(on-demand)* | **Positional Grandmaster**: Powered by deep neural networks for Xiangqi. Maximum tactical and strategic accuracy, running 100% inside the user's browser. |
| **3** | **ChessDB Cloud**<br>`chessdb` | Public Cloud | **0 MB** *(external API)* | **Massive Global Library**: Directly queries the free public [ChessDB](https://www.chessdb.cn) API (`action=queryall`). Instant evaluations and moves computed by supercomputers and endgame tablebases without local CPU overhead. |
| **4** | **Custom API**<br>`custom-api` | Private Cloud | **Configurable** | **Dedicated Server / Cluster**: Connect your own analysis server or cluster using the standard JSON REST contract (`POST /evaluate`). |

---

### 📡 Remote Engine API Specification (Remote Engine Contract)

For the **Custom API** mode, the remote server must adhere to the following interface contract:

- **Protocol & CORS**: HTTP/HTTPS with support for preflight `OPTIONS` requests and CORS headers (`Access-Control-Allow-Origin: *`).
- **Endpoint**: `POST /evaluate`
- **Request Payload**:
  ```json
  {
    "fen": "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1",
    "depth": 26,
    "movetime": 4000,
    "multiPv": 1,
    "threads": 4
  }
  ```
- **Response Payload** :
  ```json
  {
    "infoLines": [
      "info depth 20 seldepth 28 score cp 15 nodes 182930 nps 450000 time 406 pv b2e2 b9c7"
    ],
    "bestmove": "b2e2"
  }
  ```

---

## 📖 Xiangqi Rules & Piece Guide

For players unfamiliar with Chinese Chess, here is a quick reference:

| Piece | Red (Hanzi) | Black (Hanzi) | Western Icon | Movement Rules |
|---|:---:|:---:|:---:|---|
| **General / King** | 帥 (*Shuài*) | 將 (*Jiàng*) | **K** | Moves 1 step orthogonally within the 3×3 **Palace**. Must not face opponent's King directly on an open file. |
| **Advisor / Guard** | 仕 (*Shì*) | 士 (*Shì*) | **A** | Moves 1 step diagonally within the 3×3 **Palace**. |
| **Elephant / Minister** | 相 (*Xiàng*) | 象 (*Xiàng*) | **E** | Moves 2 steps diagonally. Cannot cross the **River**. Blocked if the intermediate diagonal intersection (*Elephant Eye*) is occupied. |
| **Horse / Knight** | 傌 / 马 (*Mǎ*) | 馬 / 马 (*Mǎ*) | **H** | Moves 1 step orthogonally then 1 step diagonally. Blocked if adjacent orthogonal intersection (*Horse Leg*) is occupied. |
| **Chariot / Rook** | 俥 / 车 (*Jū*) | 車 / 车 (*Jū*) | **R** | Moves any number of unoccupied squares orthogonally (identical to western Rook). |
| **Cannon** | 炮 (*Pào*) | 砲 (*Pào*) | **C** | Moves like a Rook when not capturing. To capture, it must jump over exactly one piece (*Screen*) of either color. |
| **Soldier / Pawn** | 兵 (*Bīng*) | 卒 (*Zú*) | **P** | Moves 1 step forward before crossing the River. After crossing, can move 1 step forward or 1 step horizontally. Never moves backward. |

---

## 📚 Historical Games Database

Xiangqi Forge features a built-in encyclopedia of iconic games:

1. **《七星聚会》 (Qi Xing Ju Hui / Gathering of Seven Stars - 1808)** — The crown jewel of Xiangqi endgame studies from the Qing Dynasty *Baihuan Qipu*.
2. **Master Clashes** — High-stakes tournament matches between modern grandmasters (such as Wang Tianyi, Zheng Weitong, Hu Ronghua, and Lu Qin).
3. **Tactical & Tactical Studies** — Classic checkmate patterns (*Tsume Xiangqi*), opening traps, and endgame demonstrations.

---

## 🌐 Internationalization (i18n)

The interface is completely internationalized across 8 languages:
- **Français** (French)
- **English**
- **Deutsch** (German)
- **Español** (Spanish)
- **Русский** (Russian)
- **简体中文** (Simplified Chinese)
- **繁體中文** (Traditional Chinese)
- **Tiếng Việt** (Vietnamese)

The language of a visit is resolved in three steps, in this order: the choice the visitor saved,
otherwise the first language the browser declares that matches one of the eight, otherwise
**English**. A detected language is not saved, so moving the system to another language is followed
on the next visit unless the visitor chose one.

Translations are strictly typed via the `TranslationDictionary` interface in `src/modules/i18n/types.ts`
and stored in `src/modules/i18n/translations.ts` — a missing key in any language is a compile error.

---

## License

The original application code is **proprietary**, not open source. See the root
[`LICENSE`](./LICENSE) for the scope and reserved rights (`license: "UNLICENSED"` in
`package.json`). Access to the repository is not a general permission to reuse or distribute
the application; rights already granted and rights under the hosting platform's terms remain
unaffected.

**Third-party components retain their own licenses.** In particular, the bundled
Fairy-Stockfish engine remains GPLv3, and its corresponding source archive is still available
from the application's License dialog at `/engine/fairy-stockfish-nnue-src.zip`. Dependencies
and future MIT-licensed engine code keep their own notices; none is relicensed as proprietary.
The [provenance policy and inventory](./docs/reference/provenance.md) identify boundaries and
outstanding provenance checks. UCI messaging alone is not proof that a combined distribution
is compliant; qualified review remains a release requirement, including for Web/Android with
Fairy-Stockfish.

---

## 🤝 Contributing

Bug reports and suggestions are welcome. Before contributing source code, agree the applicable
permissions and contribution terms with the relevant rights holders; submitting a change does
not itself transfer copyright. The following workflow is for authorized contributors:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Ensure all tests pass (`bun run test` or `npm test`)
4. Verify build succeeds (`bun run build`)
5. Follow the conventions in [`AGENTS.md`](./AGENTS.md) (module boundaries, i18n, test placement)
6. Commit your changes (`git commit -m 'feat: add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request
