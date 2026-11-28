# XIANGQI FORGE — AGENT GUIDE

Working rules for AI agents (and humans) changing this codebase.
`README.md` is the user-facing overview; this file is the contract for modifying code.

> **Keep this file true.** If your change alters a command, a directory's responsibility, a
> cross-cutting convention, or a security invariant described below, update this file in the
> same commit. Use §3 to verify changes. Historical verification is recorded in
> [`docs/explanation/releve-w17-2026-11-18.md`](./docs/explanation/releve-w17-2026-11-18.md);
> current mobile validation is tracked in the [mobile test plans](./docs/how-to/mobile-test-plan.md).

## Sub-agent Delegation

- Use `architecture-explorer` for bounded architecture questions, `test-writer` to propose tests, and `reviewer`
  for diff and test review. Their scopes and tool access are defined in `.github/agents/`.
- Delegate only when a separate context materially helps. Keep a continuous investigation together;
  do not launch agents merely because a task touches several files.
- The main agent remains responsible for user decisions, edits, and verifying delegated findings.

## 0. QUESTIONS, REQUESTS, AND UNAUTHORISED CHANGES

Before acting or replying, read and follow the complete
[`docs/reference/guide-style-et-conduite-agent.md`](./docs/reference/guide-style-et-conduite-agent.md).
The following reminders do not replace its rules, conditions or examples.

**0.1–0.2** A question is not permission to change files; answer questions first and list
requested actions separately.

**0.3–0.5** Do not exceed the request or change unmentioned behaviour; when a consequential
choice has viable alternatives, present their advantages, disadvantages and reversibility, and
wait for the user's choice.

**0.6–0.9** Quote and verify file facts; verify third-party console paths, acknowledge and undo
unauthorised changes, and treat the scope of each request literally.

**0.10–0.11** Explain consequences in plain French, define technical terms, and gloss Chinese
terms at first use using the glossary; code and tool identifiers stay English.

**0.11 bis** Documentation is French except `AGENTS.md`, `docs/decisions/**` and the root
`README.md`, which are English; a document keeps its language unless translation is requested.

**0.12–0.13** Put the conclusion first, situate cited symbols, and number plan lots in executable
order with their actual dependencies, files and tests.

**0.13 bis** Announce a compacted conversation on the first line and identify what is no longer
available verbatim; never reconstruct a quotation as an original.

**0.14–0.15** Check every change against the user's request; never run `git reset --hard` or
`git clean` in any form without explicit prior confirmation.

## 1. SCOPE

**v1 scope:** a browser-only app with local play and analysis; no server, accounts or database.
Future connected or paid features remain open, not prohibited: adding them requires an explicit
roadmap/ADR decision and an update to this guide. Until then, do not pre-wire backend, database,
auth, payment, SSR, state-management or UI-kit dependencies.

Keep core logic portable and persistence in existing storage modules. Do not describe the
product as permanently account-free or offline-only. Any future account, payment or personal-data
feature must update the privacy policy, terms, cookie/tracker inventory and
[`docs/how-to/pre-publication-checklist.md`](./docs/how-to/pre-publication-checklist.md) in the
same change. See the [deferred server roadmap](./docs/roadmap/deferred/server-features-and-accounts.md)
and ADR-018 for context.

## 2. STACK (WHAT IS ACTUALLY INSTALLED)

Vite builds the React/TypeScript SPA; Tailwind CSS and `lucide-react` provide styling and icons,
and Zod validates boundary data. Vitest (with per-file `happy-dom` when needed) runs unit and
integration tests. Playwright runs browser tests, including axe accessibility scans; the Page
Object lives in `e2e/pages/`. ESLint, Prettier, actionlint and shellcheck provide static checks.
Installed versions are owned by [`package.json`](./package.json).

**External runtime dependencies are exactly:** `react`, `react-dom`, `zod`, `lucide-react` (plus the
internal workspace package `@xiangqi-forge/core`, whose sole dependency is `zod`).
There is **no** `clsx`, `tailwind-merge`, `shadcn/ui`, router, or state library — do not import
or assume them. Class names are composed with template strings. Add a dependency only when the
task truly needs it, and explain why in the PR.

**Toolchain:** Bun 1.4.4 is preferred for dependencies (`bun.lock` is committed) and CI uses
Node.js 22 LTS (22.13 or later) for tooling. `npm run` scripts also work on supported Node versions.
GitHub Actions builds static assets with Bun 1.4.4 and publishes them to Cloudflare Workers.
Scripts are the source of truth (`package.json`).

> ⚠️ **`bun test` is wrong here.** That runs Bun's built-in runner, not Vitest. Use `bun run test`
> (or `npm test`).

## 3. COMMANDS & DEFINITION OF DONE

Commands live in [`package.json`](./package.json); development in the [README](./README.md#development-server);
tests in [`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md); scripts in
[`scripts/README.md`](./scripts/README.md); CI in [`docs/reference/ci-cd-architecture.md`](./docs/reference/ci-cd-architecture.md).

A change is **done** only when:

1. `bun run typecheck` is clean — the root `tsc` and the DOM-free `packages/core` `tsc`
   (no `any`-casting your way out; see §8).

2. `bun run test` is green — no pre-existing test may be deleted or weakened to make a new one pass.

3. Behaviour added or changed in the UI has a Vitest test, and a critical user flow has an E2E
   assertion. Rules/board/engine changes without tests are not accepted.

4. New user-facing text exists in **all 8** language dictionaries (§5.3).

5. No stray `console.log` debugging remains. Production builds drop `console`/`debugger`
   (`vite.config.ts`), so logging is useless in prod and misleading in dev — surface problems
   through component state/error UI instead.

6. **A roadmap chantier whose last item lands is closed in the same change.** Delivering the final
   lot means: move the plan from `docs/roadmap/current/` to `docs/roadmap/archive/`, give it its row
   in `docs/roadmap/archive/README.md`, update the tree and the three roadmap tables of
   `docs/README.md`, and make the plan's own header state the closure with the delivery commits.
   Closing is the last step of the last item, not a follow-up task someone has to remember later: a
   finished plan left in `current/` keeps claiming work that no longer exists. `docs-integrity.test.ts`
   guards the tree; nothing guards the status, which is exactly why this is written here.

### 3.1 The pre-PR gate runs once, before the pull request

**Never open or update a pull request without the user's explicit approval.** Run the full gate
**once, immediately before opening or updating it**, not after every turn:

```bash
bun run typecheck && bunx prettier --check . && bun run lint && bun run test
```

**Bun first, npm only if unavailable.** Dependencies are locked with Bun (`bun.lock`), so prefer
`bun run` and `bunx`. Use `npm run`, `npx` or `node_modules/.bin` only when Bun is unavailable;
that is never a reason to skip a gate step:

| Preferred | Same result without Bun | Note |
| :--- | :--- | :--- |
| `bun run typecheck` | `npx tsc --noEmit && npx tsc -p packages/core/tsconfig.json --noEmit` | both projects, as the script does |
| `bunx prettier --check .` | `npx prettier --check .` | |
| `bun run lint` | `npx eslint . --max-warnings=0` | |
| `bun run test` | `npx vitest run` | never `npx bun test`, and never Bun's own runner |
| `bunx vitest run <file>` | `npx vitest run <file>` | targeted run between two gate passes |

State in the reply which command column you used.

**Never commit `package-lock.json`.** `bun.lock` is the sole lock file: keep the ignore entry and
revert any commit containing `package-lock.json` before pushing.

The four required commands catch separate failures: core type errors, formatting rejected by CI,
React Hook mistakes and test regressions.

Three defects reached CI green-locally-but-red-remotely because this gate was run piecemeal with
`npx` and without Prettier; a red pull request costs a review round.

Between gate runs, check only affected tests with `bunx vitest run <file>` (or
`npx vitest run <file>` without Bun); do not repeat the full gate after each edit.

Before pushing, run `bun run lint` and `bun run format:check`. CI also runs
`bun run lint:workflows`; actionlint checks each workflow `run:` block with shellcheck, and fails
if shellcheck is missing. Run `bun run format` or enable format-on-save in `.vscode/settings.json`.

See [`docs/reference/ci-cd-architecture.md`](./docs/reference/ci-cd-architecture.md) for CI job
selection rules.

## 4. REPO MAP

See [`docs/reference/module-responsibilities.md`](./docs/reference/module-responsibilities.md)
for the module map and
[`docs/README.md`](./docs/README.md) for the documentation index. Preserve these boundaries:

- `packages/core` is portable pure TypeScript, with no React/RN, DOM, storage, Worker, Blob,
  Node built-ins or bundler APIs. Import it only through `@xiangqi-forge/core/<subpath>`.
- Keep source assets in `assets-src/` with provenance; `public/` is copied into the build.
  Never edit third-party `public/engine/` files. The offline toolchain in
  `scripts/fairy-stockfish/` never runs in `dev`, `build` or CI; see [`scripts/README.md`](./scripts/README.md).
- Import across modules through barrels where provided. `ui-primitives` imports no app module;
  `board-ui` imports no game module; game, review, solo and PGN-export modules import no
  `board-ui`; `preferences` imports only Zod, core and itself. Keep runtime imports acyclic.
- `board-ui` draws, not decides: keep decoration stateless, never validate moves in `useBoardDrag`,
  preserve layer order and `data-testid`, reuse `PieceArtwork`, and do not hide clipped captures
  with page overflow. Keep player projection outside `App.tsx` and `board-ui`.
- `e2e/pages/XiangqiPage.ts` owns E2E selectors. Preserve its selectors and accessible roles;
  follow [`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md).

## 5. CROSS-CUTTING RULES

### 5.0 UI/UX design reference

[`docs/reference/design-system.html`](./docs/reference/design-system.html) is the reference for
the application's design. Consult it and follow its applicable rules whenever a task concerns the
user interface or user experience, including design proposals and implementation.

### 5.1 Core purity

`xiangqi-core` stays pure: no React, DOM, storage or network; return values, not side effects.
Only `useXiangqiGameSession` owns React state, the play-out timer and clock; keep its callees pure.
Preserve the tested Xiangqi rules: palace bounds, horse leg, elephant eye, cannon screen, river
promotion, flying general and self-check illegality.


### 5.2 Engine boundary

Keep `engineService` (analysis) and `opponentEngine` (bot moves) separate: never route bot moves
through analysis or display opponent output. Degrade failures safely, attribute evaluations by
`fen`, and do not repeat completed searches or cache interrupted, fallback or local stand-in
results. Set bot strength in `BOT_DIFFICULTY_PRESETS` and pace in `minMoveDelayMs`, never in the
façade or controller. Read and update
[`docs/reference/engine-boundary.md`](./docs/reference/engine-boundary.md); keep URL allowlists
in `safe-url.ts` and `public/engine/engine-worker.js` in plain JavaScript.


### 5.3 i18n — mandatory

Support all eight languages and translate every user-visible string; only
`game-database/memorable-games-data.ts` is exempt. A missing key never falls back to another
language. Load non-default dictionaries on demand; do not import aggregate `TRANSLATIONS` in
`src/` outside tests or resolve it in `packages/core`. Read
[`docs/reference/internationalisation.md`](./docs/reference/internationalisation.md) before
changing language detection, loading or error-screen behavior; pass dictionaries into pure core
functions.

### 5.4 E2E selector contract

E2E selectors, accessible roles and analysis `data-*` attributes are a contract: update
`e2e/pages/XiangqiPage.ts` when selectors change. Preserve the mode-specific analysis DOM rules
documented in [`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md).

### 5.5 Persistence

Read storage defensively: corrupt or absent values must not throw at startup; validate against a
schema and use a default. Reuse existing key namespaces, without introducing a third. Declare
preferences in `preferences/registry.ts`; use its storage helpers and keys, preserve historical
keys, and do not read literal keys in feature modules. The theme pre-paint script is the sole
exception and a test keeps it aligned.

Classify each setting using [`docs/reference/settings-taxonomy.md`](./docs/reference/settings-taxonomy.md).
Getting this wrong is a visible defect, and these rules have each been broken once: a setup draft
is not an effective match configuration; the board never offers a "next game" form; a frozen value
is not unfrozen by a global setting—changed engine threads/hash apply to the *next* match, never
the running search (§5.7).

### 5.6 Vite / build invariants (do not remove)

* Keep `Cross-Origin-Opener-Policy: same-origin` and
  `Cross-Origin-Embedder-Policy: require-corp` for threaded WASM; keep `worker.format: 'es'` and
  serve the engine worker from `public/`.
* Production builds keep `sourcemap: false`, `minify: 'esbuild'`, and drop `console`/`debugger`.
* Preserve Vite's loopback defaults. Extra proxy/LAN hosts are opt-in through
  `DEV_ALLOWED_HOSTS` / `PREVIEW_ALLOWED_HOSTS`; never commit a wildcard.


### 5.7 Course of a game

Keep move outcomes in pure `game-mode/` functions, never inline in hooks; do not construct
`GameResult` manually or store rendered text instead of `terminationCode`/`terminationParams`.
Undo restores the clock before PGN changes; start bot games through `useMatchSetup`; hold early
bot moves with `useBotRequestGate`, not a free-standing timer. Confirm resignation before applying
it; confirmation does not pause the clock.
Read and update [`docs/reference/game-course.md`](./docs/reference/game-course.md) for course
details.


### 5.8 Game modes

Use `isSoloMode` for behavior shared by `humanVsBot` and `lab`; `opponentDifficultyInMode` is the
single source for opponent choice. Custom bots and their search settings are laboratory-only; a
running match keeps its opponent resources. Read
[`docs/reference/game-modes.md`](./docs/reference/game-modes.md) before changing modes.

### 5.9 Vocabulary — one word per thing

Code names follow [`docs/reference/vocabulaire-code.md`](./docs/reference/vocabulaire-code.md);
user-facing text may use « ordinateur », “computer” or “AI”. Use `bot`/`human` and the exact mode
names `humanVsBot`, `lab`, `humanVsHumanLocal`, `botVsBot`; `solo` is shared behavior of the first
two only. `difficulty` is not `level`:
`level` is the application's 0–20 skill value or a difficulty setting; preserve `skillLevel`, but
do not describe it as UCI or engine-derived. Use `GameResult`, `engine banner`, `player row` and
`game context`. Do not use `ai`, `AI`, `computer`, `pve`, `pvp`, `PlayVsAi` or `HumanVsComputer` as code
names, shorten `humanVsHumanLocal`, or confuse `opponentEngine` with `engineService`;
`supercomputer` remains an Elo category.


### 5.10 Session wiring — `App.tsx`

Declare `App.tsx` sessions in dependency order; no hook may capture a later declaration. Follow
[`docs/reference/session-wiring.md`](./docs/reference/session-wiring.md) for the single backwards
reset link and ref rules. Never write refs during render, except the documented previous-value
mirror in `useEngineAnalysis`; `module-boundaries.test.ts` enforces this.


### 5.11 Provenance of code and embedded data

First-party code is proprietary; preserve third-party notices. Every embedded asset, dataset or
binary needs provenance. Do not use GPL-derived first-party code/data or opaque or unlicensed
binaries, or infer compliance from UCI isolation; reimplement independently with specification-
based tests. Isolate third-party engines and obtain qualified GPL review before release. See
[`docs/reference/provenance.md`](./docs/reference/provenance.md) for details. If added, the Rust
engine's MIT notice must ship on every platform; iOS builds must contain no GPLv3 artefacts.

### 5.12 Board surfaces and keyboard shortcuts

Every board surface uses `boardCommandsFor`; never re-derive when a command is available. Global
shortcuts use the shared guards in `keyboard/shortcuts.ts`. Read and update
[`docs/reference/board-commands.md`](./docs/reference/board-commands.md) for command behavior.


## 6. TESTING CONVENTIONS

Put behavior-based Vitest suites in `src/tests/` (Node by default); mock only browser/network
boundaries. Use `XiangqiPage`, no CSS selectors, and independent E2E tests. Update visual baselines
explicitly; emulation is not real-device evidence. Read
[`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md) before changing tests.

## 7. SECURITY INVARIANTS (URLS, FETCH, REGEX)

The source of truth for engine URL validation is
[`packages/core/src/engine/safe-url.ts`](./packages/core/src/engine/safe-url.ts), verified by
[`src/tests/safe-url.test.ts`](./src/tests/safe-url.test.ts). Never pass a raw URL to `fetch`;
validate at the network sink, validate untrusted data with Zod, and keep regular expressions
linear. Do not duplicate URL validation.

Before changing URL handling, network calls or related validation, read and preserve every rule
in [`docs/reference/securite-url-reseau.md`](./docs/reference/securite-url-reseau.md), including
the additional address tests required if the metadata-address guard changes. Sonar configuration
is documented in [`docs/reference/sonarcloud-automatic-analysis.md`](./docs/reference/sonarcloud-automatic-analysis.md);
keep new source in `src/` or `packages/core/src/` so it is analysed.

## 8. CODE STYLE

* **TypeScript strictness:** `strict`, `exactOptionalPropertyTypes`, `noUnusedLocals`,
  `noUnusedParameters`, `noFallthroughCasesInSwitch`. Optional props must be omitted, not set to
  `undefined`; unused parameters are errors (prefix with `_` only when genuinely required).

* Prefer `interface`s and discriminated unions for state/events, `type` imports for types
  (`import { type Foo }` / `import type`), `as const` for literal tables.

* Use `z.infer` for anything crossing a boundary; derive types from schemas rather than
  duplicating them.

* Formatting: use Prettier (2-space indent, single quotes, semicolons, trailing commas in multiline
  literals). `.prettierignore` excludes vendored engines, generated files and out-of-scope paths.
  Named exports and per-module barrels throughout; `App.tsx` is the only default export.

* Imports use **relative paths** (`../modules/...`). No path alias is configured (a former
  `@/*` alias was removed) — don't introduce one.

* Comments and JSDoc are in **English** (some legacy French comments remain — leave or translate,
  don't copy the habit). Identifiers, keys, and API/type names are English. French is an
  **interface** language, not the source language of code; all UI copy goes through i18n (§5.3).
  Code is English (`docs/**` is not): per §0.11 bis, the documentation under `docs/**` is French,
  root `README.md` is English, and this guide is English. French also remains the language of the
  written exchange with the user — replies, commit messages, pull-request bodies — which obeys
  §0.11 and carries no anglicisms.

* React: function components, hooks at the top, `useCallback`/`useMemo` only where identity
  matters (worker message handlers, effects).

* `any` and non-null `!` exist in a handful of legacy spots (UCI/worker bridges, tests). Don't add
  new ones: narrow unknown input with Zod or a type guard instead of asserting.

* **File size guardrail:** Production source files (`src/`, `packages/core/src/`, excluding
  `src/tests/**`, locale dictionaries, and declared data files) are capped by ESLint `max-lines`
  (500 code lines, skipping blanks/comments). Legacy files above the cap are ratcheted at their
  current raw line count in `eslint.config.mjs`; do not raise a ceiling — split the file and
  remove it from the ratchet. A second, non-blocking pass (`bun run lint:size`,
  `eslint.size-warnings.config.mjs`) warns at 300 code lines with the same accounting and
  exclusions, to flag files drifting toward the cap early; its warnings never fail anything.

### 8.1 Documentation Conventions (TSDoc)

TSDoc blocks and inline comments are in English. Document module barrels and non-trivial source
files, and match the level of detail to the module: exhaustive for core rules, engines and
parsers; targeted for UI and stateful modules; minimal for internal helpers and tests.

Before documenting code, read
[`docs/reference/documentation-code.md`](./docs/reference/documentation-code.md), which defines
the required tags, file-level structure, error behavior, examples, and performance or memory
constraints.

## 9. CHANGE CHECKLIST

* [ ] Every file changed traces to an explicit request; propose unrequested improvements with
  advantages and disadvantages instead of applying them (§0, §0.14).
* [ ] Deferred plan lots stay in order and list their real dependencies (§0.13).
* [ ] Behavior is in its owning module; TypeScript responsibility changes update
  [`docs/reference/module-responsibilities.md`](./docs/reference/module-responsibilities.md) and
  the subsystem reference when one exists.
* [ ] Run the §3.1 pre-PR gate once before opening or updating a pull request; add or update tests
  for changed behavior. Close a roadmap plan in the same change when its final item lands (§3).
* [ ] Translate new UI text into all eight languages; preserve test ids and roles or update
  `e2e/pages/XiangqiPage.ts`.
* [ ] Engine changes still degrade safely and validate settings with Zod; keep COOP/COEP headers,
  worker wiring and build configuration intact unless they are in scope.
* [ ] Do not edit `public/engine/` or `scripts/fairy-stockfish/`; justify any new runtime
  dependency. Keep CI and screenshot scripts distinct from the offline engine toolchain.
* [ ] Record provenance for every new or changed embedded dataset or binary; add no GPL-derived
  first-party code or data to `src/`, shared packages or a future `apps/mobile` (§5.11).
* [ ] Keep this guide current when a command, directory responsibility, cross-cutting convention
  or security invariant changes.
