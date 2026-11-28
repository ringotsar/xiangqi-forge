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

**Current state (v1):** Xiangqi Forge is a **client-only SPA** for Chinese Chess (Xiangqi): board
state, rules, move generation, FEN/PGN handling, and AI analysis. Everything runs in the browser
— including the WASM Stockfish engine and the optional cloud analysis calls. The shipped app has
no backend, no auth, no database and no SSR, and stores preferences in `localStorage` only
(theme, language, engine/sound settings, sidebar state).

**This scope is a description of v1, not a permanent ban.** The product may later add a
connected mode (possibly required), paid features, user data and problem/game databases. Those
are **open directions**, not forbidden ones — they are simply out of scope until they get their
own decision. See `docs/roadmap/deferred/server-features-and-accounts.md` and `ADR-018` in
the roadmap.

* **Do not pre-wire server capabilities in a feature branch.** Adding a backend, an auth
  provider, a database, payments or SSR requires its own explicit decision (roadmap/ADR entry)
  **and** an update to this file in the same PR. Until that decision exists: do not introduce
  Next.js/SSR, Postgres/Drizzle, an auth SDK, a payment SDK, a state-management library, or a UI
  kit "for future needs".

* **Keep the door open without building the hallway.** Core logic (`xiangqi-core`,
  `pgn-parser`, engine façade) stays pure TypeScript with no React/DOM/storage imports, so it
  can later run behind an API or on a server. Route persistence through the existing storage
  modules instead of scattering new `localStorage` calls. No file, URL, schema or copy may
  present « no account, forever offline » as an architectural guarantee: offline play and local
  analysis remain a **product promise**, but the wording must not paint a future account model
  into a corner.

* **Legal follows the feature.** Any account, payment or personal-data feature updates, in the
  same change: privacy policy, terms of use (and sales terms if paid), cookie/tracker inventory,
  and the pre-publication checklist (`docs/how-to/pre-publication-checklist.md`).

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

[`package.json`](./package.json) is the source of truth for commands. See the [README's
development instructions](./README.md#development-server) for running the app,
[`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md) for test commands, and
[`scripts/README.md`](./scripts/README.md) for developer and screenshot scripts. CI jobs and
deployment are described in [`docs/reference/ci-cd-architecture.md`](./docs/reference/ci-cd-architecture.md).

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

**Never open a pull request without the user's explicit approval.** Everything up to it — branch,
gate, a drafted body — is part of the work; the `gh pr create` step itself waits for a clear
go-ahead in the conversation. An agent never opens one on its own initiative, however small the
change.

Not after every turn. A turn that touches a file and ends is not a release point; the moment the
branch becomes reviewable is the pull request. Run the whole gate **once, immediately before opening
or updating a pull request**:

```bash
bun run typecheck && bunx prettier --check . && bun run lint && bun run test
```

**Bun first, npm as a fallback.** The repository installs and locks its dependencies with Bun
(`bun.lock`), so `bun run` and `bunx` are the preferred way to reach every tool. Use `npm run`,
`npx` or `node_modules/.bin` **only when Bun is not installed where the work is done** — an
environment without Bun is not a reason to skip a step of the gate:

| Preferred | Same result without Bun | Note |
| :--- | :--- | :--- |
| `bun run typecheck` | `npx tsc --noEmit && npx tsc -p packages/core/tsconfig.json --noEmit` | both projects, as the script does |
| `bunx prettier --check .` | `npx prettier --check .` | |
| `bun run lint` | `npx eslint . --max-warnings=0` | |
| `bun run test` | `npx vitest run` | never `npx bun test`, and never Bun's own runner |
| `bunx vitest run <file>` | `npx vitest run <file>` | targeted run between two gate passes |

Say in the reply which column was used: a gate run through npm is still a gate, and the reader must
be able to tell how it was checked.

**`package-lock.json` is never committed.** Installing with npm writes a `package-lock.json` at the
checkout root; the repository locks its dependencies with `bun.lock` alone, and a second lock file
would drift from it. `.gitignore` keeps the file out of Git so `git add -A` cannot sweep it into a
commit: never remove that entry to commit the file, and revert any commit that contains it before
pushing.

Why each one is in the gate, and none of them is optional:

| Command | What it catches that the other three miss |
| :--- | :--- |
| `bun run typecheck` | a type error in `packages/core`, whose separate `tsconfig.json` the root `tsc` never reads |
| `bunx prettier --check .` | a line left over the width limit — CI fails on it before any test runs, and nothing else sees it |
| `bun run lint` | a React Hook dependency mistake, which compiles and whose tests may still pass |
| `bun run test` | regressions covered by the existing tests |

Three defects reached CI green-locally-but-red-remotely because this gate was run piecemeal with
`npx` and without Prettier; a red pull request costs a review round.

Between two runs of the gate, verify only what the change can break: `bunx vitest run <file>` (or
`npx vitest run <file>` without Bun) for the files touched, and nothing else. Do not re-run the four
commands after every edit.

Run `bun run lint` and `bun run format:check` before pushing. GitHub Actions runs both and
`bun run lint:workflows` in `checks`, without modifying files. Anything under `.github/**` must
stay shellcheck-clean: actionlint hands every `run:` block to shellcheck, and a missing
shellcheck fails the job instead of skipping the lint. To avoid that CI failure, run
`bun run format` (or enable format-on-save in your editor through `.vscode/settings.json`) before
pushing your commits.

The rules that select CI jobs for a change are described in
[`docs/reference/ci-cd-architecture.md`](./docs/reference/ci-cd-architecture.md).

## 4. REPO MAP

The directory and file map is in
[`docs/reference/module-responsibilities.md`](./docs/reference/module-responsibilities.md);
[`docs/README.md`](./docs/README.md) owns the documentation tree and index.

- `packages/core/*` stays portable, pure TypeScript: no React/RN, DOM (`window`, `document`,
  `localStorage`, `Worker`, `Blob`), Node built-ins or bundler APIs. Cross-package imports use
  `@xiangqi-forge/core/<subpath>`, never relative paths. Its `tsconfig.json` and
  `src/tests/module-boundaries.test.ts` guard this boundary.
- `assets-src/*` contains source assets only; add or move one only with its provenance record.
  Ordinary `public/*` assets are copied verbatim into the build, so keep only assets the app uses.
  Never edit third-party files in `public/engine/*`.
- The offline engine toolchain in `scripts/fairy-stockfish/` never runs in `dev`, `build` or CI;
  its commands and the other scripts are documented in [`scripts/README.md`](./scripts/README.md).
- `e2e/pages/XiangqiPage.ts` is the single Page Object to update when a selector changes.
  Preserve accessible roles and the `data-*`/`data-testid` contract; test procedures are in
  [`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md).
- Import from a module barrel when crossing module boundaries; `board-ui` and `app-shell`
  intentionally have none. `ui-primitives` imports no application module; `board-ui` imports no
  game module at runtime; `game-mode`, `game-review`, `solo-game` and `pgn-export` import nothing
  from `board-ui`; `preferences` imports only Zod, core subpaths and its own files, and owns the
  sound and theme-mode contracts re-exported by their UI modules. Keep the graph free of runtime
  import cycles. `src/tests/module-boundaries.test.ts` guards these rules.
- Keep board decoration stateless; do not validate moves in `useBoardDrag`. Reuse
  `PieceArtwork`, do not infer icon mode from optional `iconSet`, and never hide overflow to mask
  clipped captures. Preserve drawing-layer order and keep player display logic out of `App.tsx`
  and `board-ui` out of the pure projection.

## 5. CROSS-CUTTING RULES

### 5.0 UI/UX design reference

[`docs/reference/design-system.html`](./docs/reference/design-system.html) is the reference for
the application's design. Consult it and follow its applicable rules whenever a task concerns the
user interface or user experience, including design proposals and implementation.

### 5.1 Core purity

`xiangqi-core` (board, coordinates, rules, game, termination, FEN) must stay **framework-agnostic**:
no React, no DOM, no `window`/`localStorage`, no network. Return values, not side effects. The one
hook in the module (`useXiangqiGameSession`) is the only place allowed to touch React state, timers
(`setInterval` for the play-out loop) and the clock — keep everything it calls pure. This is what
makes the rules testable in the Node Vitest environment.

Invariants that must keep working (each has tests — extend them, don't bypass them): palace
bounds, horse leg, elephant eye, cannon screen, soldier river promotion, flying general, and
self-check illegality.


### 5.2 Engine boundary

**Two engine instances, one job each, one rule between them: nothing crosses.** `engineService`
analyses (display, game review, the bot's draw decisions); `opponentEngine` picks the bot's moves in
`humanVsBot`, `lab` and `botVsBot`. Each owns its workers, options and search queue. Never route a
bot's move through `EngineService`, nor an analysis through `OpponentEngine`; nothing the opponent's
instance reports may reach the display. Do not move the URL allowlists out of `safe-url.ts`; do not
port `public/engine/engine-worker.js` to TypeScript.

**A failure degrades, it never crashes.** Retire a failed worker, release its queue, ignore its late
messages, and never disable a healthy worker because an older search failed. **An evaluation belongs
to the position named by its `fen` field**, never to what is on screen when it arrives. **A completed
analysis is never searched twice**; an interrupted one, a fallback result and a local stand-in for a
cloud provider are never remembered. Any new way of ending or redirecting a search keeps those two
distinctions (the cache in `engine-service.ts`, the display rules in `analysis-display.ts`).

**A bot's strength is its search settings**, one set per bot in `BOT_DIFFICULTY_PRESETS`; a bot's
pace is `minMoveDelayMs`. To change a bot, change its values there — never add a strength rule to the
façade or the controller, and never make a difficulty depend on an option only one engine has.

The modules, the degradation paths, the four analysis modes, the mobile limits, the display rules,
`ANALYSIS_AIDS` and the reasoning behind each of these invariants are described once, in
[`docs/reference/engine-boundary.md`](./docs/reference/engine-boundary.md) — read it before touching
the engine, and update it in the same change.


### 5.3 i18n — mandatory

Support `fr, en, de, es, ru, zh-CN, zh-TW, vi`. A stored choice takes precedence over browser
detection; the final default is English. Translate all user-visible text in all eight languages;
the French editorial catalogue in `game-database/memorable-games-data.ts` is the documented
exception. Never fall back to another language for a missing key: development returns `⚠<path>`
and warns; production returns the raw path.

Only the default dictionary ships in the entry chunk; load the others on demand. Never import
the aggregate `TRANSLATIONS` in `src/` outside tests or resolve it inside `packages/core`.
Pass dictionaries into pure functions. Preserve the existing asynchronous language-switch and
error-screen rules in
[`docs/reference/internationalisation.md`](./docs/reference/internationalisation.md).

### 5.4 E2E selector contract

\~100 `data-testid` attributes are consumed by `e2e/pages/XiangqiPage.ts`. Renaming/removing a
testid is a breaking change: update the Page Object in the same commit. Specs also use
`getByRole`/`getByLabel`, so keep accessible roles/labels intact.

`board-area`, `evaluation-bar`, `evaluation-graph`, `engine-best-move-arrow` and
`engine-status-bar` also carry `data-*` attributes (`data-fen`, `data-ply`, `data-score-red`,
`data-evaluated-fen`, `data-evaluations`, `data-uci`, `data-searching`) read by
`XiangqiPage.captureAnalysis()`; treat them as part of the same contract. `evaluation-bar`,
`evaluation-graph` and `engine-best-move-arrow` are absent from the DOM in `humanVsBot` and `humanVsHumanLocal`
(§5.2), `engine-status-bar` is absent there and in `botVsBot`, and in `lab` each of the four
is present exactly when its switch `lab-aid-<aid>` (`role="switch"`, `aria-checked`) is on.

### 5.5 Persistence

Read stored values defensively (try/catch, schema check and default): corrupt or absent
`localStorage` must not throw at startup. Reuse the existing key namespaces; do not introduce a
third.

Declare every stored preference and its metadata in `src/modules/preferences/registry.ts`.
Feature modules keep their `load*`/`save*` helpers but delegate storage and fallback handling to
`loadPreference`/`savePreference`. Do not read a literal storage key in a feature module; use the
registry key and preserve historical keys through `legacyKeys`. The theme pre-paint script in
`index.html` is the sole hand-written reader; a test keeps it aligned with the registry.

Before adding a setting, classify it using
[`docs/reference/settings-taxonomy.md`](./docs/reference/settings-taxonomy.md): preference
(portable or device), start-of-game parameter, or session state. A draft is not the effective
match configuration, and game parameters stay frozen for the running match: engine thread/hash
changes apply to the next match only (§5.7).

### 5.6 Vite / build invariants (do not remove)

* `server.headers` sets `Cross-Origin-Opener-Policy: same-origin` and
  `Cross-Origin-Embedder-Policy: require-corp` — required for the threaded WASM engine
  (SharedArrayBuffer). Removing them silently breaks analysis.

* `worker.format: 'es'`; the engine worker is served from `public/`, not bundled.

* Prod build sets `sourcemap: false`, `minify: 'esbuild'`, and drops `console`/`debugger`.

* Vite keeps the loopback hosts accepted by default. Optional proxy/LAN hostnames are
  opt-in through `DEV_ALLOWED_HOSTS` and `PREVIEW_ALLOWED_HOSTS` (comma-separated);
  bind with `0.0.0.0` when needed, but do not commit a sandbox-specific wildcard.


### 5.7 Course of a game

**A move's meaning is a pure function of `game-mode/`, never an inline branch in a hook**: add an
ending, a result or a header to `game-flow.ts` / `game-records.ts` / `bot-move.ts`, and never build a
`GameResult` by hand. A result carries a machine `terminationCode` and optional `terminationParams`,
never a pre-rendered sentence. **Undo restores the clock before changing the PGN**; **a new bot game
leaves through `useMatchSetup`**; **a bot move found early is held by a timer owned by
`useBotRequestGate`**, never by a `setTimeout` left in the scheduler, so a pause, a restart, a flag, a
mode change or an unmount settles it at once. **Resignation is asked before it is applied**, and the
question is a UI state, never a pause: the clock keeps running under it.

The hook order (which is a dependency constraint, not a preference), what survives a same-tick
action, the clock rules of an untimed session and the `TerminationCode` list live in
[`docs/reference/game-course.md`](./docs/reference/game-course.md).


### 5.8 Game modes

`GameMode` (`game-mode/types.ts`) has five values: `analysis`, `humanVsBot`, `humanVsHumanLocal`,
`botVsBot` and `lab`. Adding a mode updates `GAME_MODES`, both turn switches, the sidebar,
`GameModeSelector`, `InterruptGameModal` and the `ui.sidebar.mode*` translations.

`humanVsBot` and `lab` share solo-game behavior; use `isSoloMode(mode)` for that shared behavior.
`opponentDifficultyInMode` is the single source of the opponent choice. The custom bot is only
available in `lab`; `humanVsBot` has no opponent search settings. A running match keeps the
opponent resources frozen at start or resume. The laboratory's analysis panel stays visible before,
during and after a game.

Read [`docs/reference/game-modes.md`](./docs/reference/game-modes.md) before changing mode behavior;
it owns the detailed mode and panel rules. Covered by `lab-mode.test.tsx`, `analysis-aids.test.tsx`,
`engine-settings-modal.test.tsx`, `game-mode.test.ts` and `e2e/laboratory.spec.ts`.

### 5.9 Vocabulary — one word per thing

Code identifiers, test ids, translation keys, filenames, comments and test titles follow
[`docs/reference/vocabulaire-code.md`](./docs/reference/vocabulaire-code.md); user-facing text may
use « ordinateur », “computer” or “AI”.

Use `bot` and `human`; keep the mode names `humanVsBot`, `lab`, `humanVsHumanLocal` and
`botVsBot`. `solo` names only the behavior shared by `humanVsBot` and `lab`, never one mode.
Use `difficulty`, not `level`, for a bot choice; `level` means the application's 0–20 skill
level or a setting within a difficulty. Keep `skillLevel` compatible, and never describe it as a
UCI option or engine-derived value. Use `GameResult`, `engine banner`, `player row` and
`game context` for their respective concepts.

Do not use `ai`, `AI`, `computer`, `pve`, `pvp`, `PlayVsAi` or `HumanVsComputer` as code names.
Do not shorten `humanVsHumanLocal`. `opponentEngine` means the bot-move engine, not the analysis
engine `engineService`; `supercomputer` remains an Elo strength category.


### 5.10 Session wiring — `App.tsx`

**Declare sessions in dependency order** (`gameSession` → `gameModeController` → `engineAnalysis` →
`gameReviewSession` → `usePgnExport`); no hook may capture a `const` declared later in the file. One
link points backwards — the controller's "reset the auxiliary state" action has to reach the engine
and the review — and it goes through **one holder, `auxiliaryResetRef`, filled in a `useEffect`
whose dependency list names both callbacks**, invoked only on user action. Every other cross-session
call is a plain argument, so the compiler sees the order. Covered by `app-wiring.test.tsx`. The
pattern to copy: [`docs/reference/session-wiring.md`](./docs/reference/session-wiring.md).

**Never write a ref during render.** A render that React throws away must leave no trace: fill the
mirror in a `useLayoutEffect` (so callbacks and timers always see the committed value, before the
paint), or — when a handler must set the value *and* read it before the next render — in the setter
that also updates the state (`useMirroredState`, `setTimeControl`).
The single documented exception is the "previous value" mirror in `useEngineAnalysis`, which by
definition cannot wait for an effect. `module-boundaries.test.ts` scans every component and hook body
and lists that exception by name.


### 5.11 Provenance of code and embedded data

Original first-party code is proprietary; third-party licences and notices remain in force.
Every copied asset or dataset needs a provenance record before merge. Do not copy GPL-derived
code or data into first-party code, accept opaque or unlicensed binaries, or infer GPL compliance
from UCI isolation. Reimplementations need an independent design and specification-based tests.
Keep third-party engines isolated and obtain qualified review of GPL distributions before release.

Read [`docs/reference/provenance.md`](./docs/reference/provenance.md) for the record template,
inventory, `C-00` specification and review checklist. The planned `packages/rust-engine` is not
present yet; when introduced, its MIT notice must travel with every platform, and iOS builds
must contain no GPLv3 artefacts.

### 5.12 Board surfaces and keyboard shortcuts

**A surface never re-derives a condition**: every command a board surface offers comes from
`boardCommandsFor(state)` in `board-ui/board-commands.ts`, read through `hasBoardCommand` and
`isBoardCommandEnabled`. Adding a command, or changing when it is offered, happens there and nowhere
else — `board-commands.test.tsx` asserts each surface against the list, mode by mode. **Every global
key listener uses the shared guards** in `keyboard/shortcuts.ts` (`isTextEntryTarget`, `hasOpenDialog`,
`isShortcutUnavailable`, `isPlainKey`): a shortcut that fires while the user types, or behind a
dialog, is a bug. Current bindings: `M` mute, `F` flip, `Space` replay.

Why the desktop strip has no play/pause during a live human match, and the full reasoning:
[`docs/reference/board-commands.md`](./docs/reference/board-commands.md).


## 6. TESTING CONVENTIONS

Put Vitest suites in `src/tests/<area>.test.ts(x)` by behaviour. Node is the default environment;
use `happy-dom` only when DOM APIs are needed. Test pure core functions directly and mock only
browser/network boundaries; prefer behavioural assertions to snapshots.

Drive E2E tests through `XiangqiPage`, never CSS-path selectors. Keep tests independent. Never
infer a real-device pass from browser emulation or documentation; record evidence in the
appropriate mobile plan. Visual comparisons must not create or approve baselines implicitly.

Before writing or changing tests, read
[`docs/how-to/tests-automatises.md`](./docs/how-to/tests-automatises.md), including the rules for
screen transitions, touch, real-engine attribution and visual baselines.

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
