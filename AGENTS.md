# XIANGQI FORGE — PROJECT RULES & ARCHITECTURE

## 1. PROJECT OVERVIEW & SCOPE
**Xiangqi Forge** is an interactive, web-based Chinese Chess (Xiangqi) platform featuring board state management, movement validation, move generation, FEN/notation handling, and AI analysis powered by pluggable local WASM engines and cloud analysis providers.

## 2. PROJECT TECH STACK
* **Frontend**: **Vite + React 18** (SPA mode, desktop-grade interface).
* **Language**: **TypeScript 5.x+** in strict mode (inherits all strictness rules from global configuration).
* **Package Manager**: **Bun** exclusively (`bun run dev`, `bun run build`, `bun test`, `bun run test:e2e`).
* **Styling & UI**: **Tailwind CSS** + **Lucide React** icons (`clsx`, `tailwind-merge`, radices shadcn/ui).
* **AI Chess Engines & Analysis Providers**: Pluggable multi-engine architecture with 4 distinct evaluation modes:
  - **Local WASM - Fairy-Stockfish HCE** (`fairy-hce`): Handcrafted classical evaluation (1.6 MB, fast, fully offline).
  - **Local WASM - Fairy-Stockfish NNUE** (`fairy-nnue`): Deep neural network model (~12 MB, grandmaster positional accuracy).
  - **Cloud Public - ChessDB** (`chessdb`): Instant evaluations & opening/endgame book from `chessdb.cn` API.
  - **Cloud Private - Custom API** (`custom-api`): Configurable REST endpoint for remote cluster/server evaluation.
* **Validation**: **Zod** for game notations, configuration schemas, and data boundaries.
* **Testing**:
  - Unit & Integration: **Vitest** (`bun run test`).
  - End-to-End: **Playwright** (`bun run test:e2e`).

*(Note: If a connected full-stack mode with user profiles, remote persistence, or SSR is introduced, adopt Next.js App Router, PostgreSQL, and Drizzle ORM as aligned with global standards).*

## 3. DOMAIN ARCHITECTURE & BEST PRACTICES
* **Pure Business Logic Isolation (Xiangqi Engine & Rules)** :
  - Keep all core Xiangqi rules (board coordinates, piece movement definitions, palace boundary constraints, river crossing transformations, check/checkmate detection, FEN parsing/serialization) strictly pure.
  - Domain rules must reside in framework-agnostic TypeScript modules without DOM, React hooks, or browser side effects to guarantee 100% testability.
* **Engine & Worker Communication** :
  - Encapsulate local WASM engine interactions in dedicated Web Workers and cloud analysis calls (ChessDB / Custom REST) in isolated service layers.
  - Strongly type all UCI commands, responses, and evaluation payloads with Discriminated Unions.
* **UI & Interaction Design** :
  - Keep UI state (move history undo/redo, flipped board view, engine analysis toggles, sound effects) decoupled from the underlying board engine state.
  - Follow accessible semantic markup for board grids, ranks, and selectable pieces.

## 4. LOCAL TESTING STRATEGY
* **Unit Tests (Vitest)** :
  - Systematically write unit tests for each piece rule, capture mechanic, and Xiangqi-specific edge cases (e.g., flying general rule, elephant blocked by eye, cannon screen mechanics, repetitive check rules).
* **End-to-End Tests (Playwright)** :
  - Write resilient E2E scenarios for critical user flows (piece selection, drag-and-drop / click-to-move, FEN loading, engine evaluation toggle) using accessibility selectors (`getByRole`, `getByLabel`).

## 5. REGULAR EXPRESSION SECURITY & PERFORMANCE (ReDoS PREVENTION)
* **Zero Catastrophic Backtracking (SonarQube S5852 / Super-linear ReDoS)** :
  - Prohibit regular expressions with unbounded nested quantifiers (e.g. `(a+)+`, `(a*)*`, `(.*a.*)*`) or greedy quantifiers anchored to string boundaries (`\/+$`, `\d+$` on unconstrained text) that induce super-linear / polynomial backtracking.
  - **Prefer Native String Operations** : For string trimming, prefix/suffix matching, and token lookups, systematically use native string methods (`endsWith()`, `startsWith()`, `includes()`, `slice()`, `indexOf()`, `trim()`) instead of regular expressions (e.g., strip trailing slashes via `while (str.endsWith('/')) str = str.slice(0, -1)`).
  - **Strict Linear Complexity ($O(n)$)** : When regular expressions are strictly necessary (e.g., FEN parsing or protocol verification), construct them with mutually exclusive, non-overlapping character classes anchored by `^` and `$`, avoiding optional overlapping groups.
  - Rely on specialized platform parsers (e.g. `new URL()`, `URLSearchParams`, Zod) for structural validation rather than complex monolithic regular expressions.
