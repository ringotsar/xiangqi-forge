# Xiangqi Forge (象棋分析器)

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3.1-61dafb?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3.7-646cff?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-4.3.5-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.0-yellow?logo=vitest)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-1.65.1-45ba4b?logo=playwright)](https://playwright.dev/)
[![Zod](https://img.shields.io/badge/Zod-4.6.7-3068b7?logo=zod)](https://zod.dev/)
[![Bun](https://img.shields.io/badge/Bun-1.4.4-fbf0df?logo=bun)](https://bun.sh/)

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
- **Board Themes**:
  - 🪵 *Classic Wood* — Traditional warm grained wood with dark burned lines.
  - 🎋 *Natural Bamboo* — Golden bamboo texture with spring-like hues.
  - 📜 *Ink & Parchment* — Antique sepia rice paper with pure calligraphic ink.
  - 🏛️ *Modern Marble* & *Slate Minimalist* — Clean contemporary aesthetic.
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
- Built-in multi-language support across all 8 supported languages: **Français** (French — default), **English**, **Deutsch** (German), **Español** (Spanish), **Русский** (Russian), **简体中文** (Simplified Chinese), **繁體中文** (Traditional Chinese), and **Tiếng Việt** (Vietnamese) with extensible typed translation dictionaries.

---

## 🏗️ Architecture & Tech Stack

```
xiangqi-forge/
├── src/
│   ├── modules/
│   │   ├── xiangqi-core/      # Pure TypeScript Xiangqi rules, board logic & FEN
│   │   ├── engine/            # Fairy-Stockfish UCI service, Web Worker & Zod schemas
│   │   ├── pgn-parser/        # PGN tokenizer, move tree, NAG parser
│   │   ├── board-ui/          # React board rendering, SVG pieces, eval bar, controls
│   │   ├── game-mode/         # Free play / vs-AI / review mode switching
│   │   ├── solo-game/         # Bots, their difficulties, panel of a game against a bot
│   │   ├── time-control/      # Clocks, time controls & forfeits
│   │   ├── game-review/       # Move classification & accuracy scoring
│   │   ├── game-database/     # Historical game library, master games & sample games adapter
│   │   ├── audio/             # Procedural Web Audio sound effects
│   │   ├── i18n/              # Multi-language provider & translation dictionaries
│   │   └── theme/             # Dark/Light mode & custom palette contexts
│   └── tests/                 # Vitest suites (unit & integration tests)
├── e2e/                        # Playwright specs + Page Object
└── public/
    └── engine/                # Fairy-Stockfish WASM (HCE + NNUE) & Web Worker scripts
```

- **Frontend Core**: [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (Strict mode: `strict: true`, `exactOptionalPropertyTypes: true`, `noUnusedLocals`/`noUnusedParameters`)
- **Build Tool**: [Vite 8](https://vitejs.dev/) with lightning-fast HMR and ESM bundling
- **CSS & UI**: [Tailwind CSS](https://tailwindcss.com/) + [Lucide React](https://lucide.dev/) icons
- **Schema Validation**: [Zod](https://zod.dev/) for validating engine parameters and application configs
- **Testing**: [Vitest 5](https://vitest.dev/) (v5.1.0)
- **Chess Engine**: [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) compiled to WebAssembly with NNUE neural network support

---

## 📁 Project Structure

```bash
xiangqi-forge/
├── index.html                     # Application HTML entry point & theme pre-loader
├── package.json                   # Bun workspaces root (`packages/*`, `apps/*`) & scripts
├── packages/
│   └── core/                      # `@xiangqi-forge/core` — pure, DOM-free TypeScript domain modules
│       └── src/                   # xiangqi-core, pgn-parser, pgn-export, time-control, i18n, engine, solo-game, game-mode, game-review, game-database
├── tsconfig.json                  # Strict TypeScript configuration (web + `@xiangqi-forge/core/*` paths)
├── vite.config.ts                 # Vite bundler configuration
├── wrangler.json                  # Cloudflare Workers static assets config (COOP/COEP via public/_headers)
├── sonar-project.properties       # SonarQube scope (sources/tests, engine excluded; mirrored in the UI)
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
    ├── modules/
    │   ├── audio/                 # Procedural Web Audio sound effects
    │   ├── board-ui/              # SVG Board, PieceView, EvaluationBar, Modals, Themes
    │   ├── engine/                # UCI EngineService, settings schema, safe URLs, fallback evaluator
    │   ├── game-database/         # Memorable games data, categories, metadata
    │   ├── game-mode/             # Mode switching & interrupt modal
    │   ├── game-review/           # Move classification and accuracy report
    │   ├── i18n/                  # LanguageContext, flags + `@xiangqi-forge/core/i18n` re-exports
    │   ├── pgn-export/            # PGN download hook + `@xiangqi-forge/core/pgn-export` serializer
    │   ├── solo-game/             # Solo game panel, game-over modal + core bot presets
    │   ├── theme/                 # DarkModeToggle, ThemeContext
    │   ├── time-control/          # Clock state and time controls
    │   └── xiangqi-core/          # Board, Game, Rules, Coordinates, Piece definitions
    └── tests/                     # Vitest suites covering all modules
```

---

## 🚀 Getting Started

### Prerequisites

CI uses [Bun](https://bun.sh/) 1.4.4 for dependencies and [Node.js](https://nodejs.org/) 22 LTS
(22.13 or later) for development tools. See `package.json` for other supported Node majors.
Use Bun to preserve the committed `bun.lock`; the scripts also work with npm.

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

### Development Server

Start the local Vite development server:

```bash
# With Bun
bun run dev

# Or with npm
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

Compile TypeScript and build the optimized production assets:

```bash
# With Bun
bun run build

# Or with npm
npm run build
```

To preview the built app locally:

```bash
# With Bun
bun run preview

# Or with npm
npm run preview
```

### Production Deployment

To trigger a remote production deployment on Cloudflare via deploy hook:

```bash
# Set your private deploy hook URL (must target api.cloudflare.com)
export CLOUDFLARE_DEPLOY_HOOK_URL="https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/<hook-id>"

# Trigger the deployment
bun run deploy:prod
# Or with npm
npm run deploy:prod
```

> **Security Note:** The deploy hook URL is a deployment credential and must never be committed to git. It is read strictly from `CLOUDFLARE_DEPLOY_HOOK_URL` (without `VITE_` prefix to prevent bundle leakage) and validated before dispatch.

For Cloudflare Pages, set the build environment variable `BUN_VERSION` to `1.4.4`
in **Settings → Environment variables** for both Production and Preview. The committed
`bun.lock` uses lockfile version 2, which requires a compatible Bun release.

> **Building or running from an archive without `.git`** (or with git unavailable) is
> supported: the dev server prints a `[vite] Git metadata unavailable` warning and starts
> normally, with the commit badge in the dev footer simply left empty. This does not
> affect production builds, which never call git.
>
> The package declares `packageManager: bun@1.4.4`.
> Production assets are served with `Cross-Origin-Opener-Policy: same-origin` and
> `Cross-Origin-Embedder-Policy: require-corp` (required for the threaded WASM engine) —
> set both by `public/_headers` on Cloudflare and by `vite.config.ts` for `dev`/`preview`.

### Local Quality Checks

```bash
bun run lint           # ESLint: TypeScript and React Hooks
bun run format         # Prettier: write formatted files
bun run format:check   # Prettier: check only, as in CI
bun run lint:workflows # Requires actionlint on PATH
```

Use [actionlint 1.7.12](https://github.com/rhysd/actionlint/releases/tag/v1.7.12) to match CI.
ESLint and Prettier are installed from `bun.lock`. VS Code recommends both extensions and
formats supported files on save once the Prettier extension is installed (configuré dans `.vscode/settings.json`).
Pour éviter tout blocage en CI, pensez à exécuter `bun run format` (ou à activer le formatage automatique à la sauvegarde dans l'éditeur) avant de pousser vos commits.
Keep the vendored `public/engine/` files and generated outputs out of formatting.
GitHub Actions runs the read-only checks in the existing `checks` job.

### Running Tests

Run the test suite using Vitest:

```bash
# Run all tests once
bun run test
# or
npm test

# Run tests in watch mode
bun run test:watch
# or
npm run test:watch
```

> `bun test` invokes Bun's own test runner, not Vitest — always use `bun run test`.

The Vitest unit and integration suites verify:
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
npx playwright test --project=mobile-chrome --project=mobile-safari
```

Supported browser baseline: Safari iOS 16.4+, Chrome Android 111+, desktop Chrome/Edge/Firefox
recent versions. The viewport keeps pinch-zoom enabled (`viewport-fit=cover`, no
`maximum-scale`), respects safe areas, and follows the system/theme colour in the status bar.

Manual real-device validation has one executable plan per Web target:

- [Web Android / Chrome](docs/test-plans/web-android-test-plan.md): Android navigation, touch,
  virtual keyboard, engine stability and a per-build execution log.
- [Web Safari / iPhone and iPad](docs/test-plans/web-safari-test-plan.md): safe areas, Safari
  bars, keyboard zoom, interrupted audio, memory and a separate per-build execution log.

The [shared mobile protocol](docs/test-plans/mobile-test-plan.md) holds the device matrix,
public test data, diagnostics and evidence rules. Plan revisions are separate from the tested
application version/SHA; every new build gets its own campaign. These documents contain no
claimed physical-device passes until actual results and evidence are recorded.

Visual comparisons are strict: missing references fail rather than being accepted automatically.
The manual [Web visual validation workflow](.github/workflows/visual-validation.yml) separates
`propose` (candidate images for review) from `compare` (reviewed references, no updates), records
the Linux/browser environment, and never commits or deploys. See the shared protocol, §8.1,
and the [local prevalidation report](docs/test-plans/g0-prevalidation-report.md) for current evidence.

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
- **Request Payload** :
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
- **Français** (French — default)
- **English**
- **Deutsch** (German)
- **Español** (Spanish)
- **Русский** (Russian)
- **简体中文** (Simplified Chinese)
- **繁體中文** (Traditional Chinese)
- **Tiếng Việt** (Vietnamese)

Translations are strictly typed via the `TranslationDictionary` interface in `src/modules/i18n/types.ts`
and stored in `src/modules/i18n/translations.ts` — a missing key in any language is a compile error.

---

## License

The original application code is **proprietary**, not open source. See the root
[`LICENSE`](LICENSE) for the scope and reserved rights (`license: "UNLICENSED"` in
`package.json`). Access to the repository is not a general permission to reuse or distribute
the application; rights already granted and rights under the hosting platform's terms remain
unaffected.

**Third-party components retain their own licenses.** In particular, the bundled
Fairy-Stockfish engine remains GPLv3, and its corresponding source archive is still available
from the application's License dialog at `/engine/fairy-stockfish-nnue-src.zip`. Dependencies
and future MIT-licensed engine code keep their own notices; none is relicensed as proprietary.
The [provenance policy and inventory](docs/architecture/provenance.md) identify boundaries and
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
4. Verify build succeeds (`bun run build` or `npm run build`)
5. Follow the conventions in [`AGENTS.md`](AGENTS.md) (module boundaries, i18n, test placement)
6. Commit your changes (`git commit -m 'feat: add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request
