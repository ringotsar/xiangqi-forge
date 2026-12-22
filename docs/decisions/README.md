# Architecture Decision Records

This folder is the **single register of architectural and product decisions** for Xiangqi Forge.
It lives outside `docs/roadmap/` on purpose: a roadmap is a working document that gets rewritten
and archived, while a decision, once accepted, must survive every rewrite. Every document that
cites a decision — `AGENTS.md`, the architecture notes, the analyses, the test plans, the source
comments — points here.

An identifier is written `ADR-<three digits>`, for example `ADR-011`. The former identifier `D11`
means `ADR-011`: the number never changed when the prefix did.

## 1. The register

`Reasoning` says how much of *why* was written down at the time the decision was taken:

* **`recorded`** — a decision file exists in this folder;
* **`partial`** — the argument exists inside a roadmap section, an analysis or the provenance note,
  but not in a file of its own;
* **`not recorded`** — only the line below exists. Do not cite such a decision as established
  reasoning: nothing was written down when it was taken, and reconstructing it now would be an
  invention.

| ID | Decision | Status | Date | Reasoning | Note |
|---|---|---|---|---|---|
| ADR-000 | Licence and engine strategy: Android Variant A (Fairy-Stockfish as a separate UCI executable through `ProcessBuilder`, GPLv3 sources served over HTTPS, **no OEX**); zero GPLv3 on iOS; own licence at the repository root (`C-00`) | ✅ Accepted | 2026-11-18 | partial | Roadmap §0.3, §7.2 |
| ADR-001 | Responsive web before native | ✅ Accepted | 2026-11-17 | not recorded | Phase 0 |
| ADR-002 | Two applications plus a shared core | ✅ Accepted | 2026-11-17 | not recorded | Option C |
| ADR-003 | React Native/Expo for Android; iOS optional | ✅ Accepted | 2026-11-17 | not recorded | No separate Kotlin/Swift |
| ADR-004 | Capacitor is not an end target | ✅ Accepted | 2026-11-17 | not recorded | Fallback only if the plan slips |
| ADR-005 | `react-native-svg` first; Skia above a profiling threshold | ✅ Accepted | 2026-11-17 | not recorded | Gate in phase 2 |
| ADR-006 | Expo Modules API rather than raw JSI | ✅ Accepted | 2026-11-17 | not recorded | Low-frequency UCI (Rust FFI and `ProcessBuilder`) |
| ADR-007 | Per-platform engine defaults: `rust` by default on iOS; `rust` for the MVP then downloadable Fairy-Stockfish HCE → NNUE on Android; `fairy-hce` + `fairy-nnue` + `rust` (fast/fallback) on Web | ✅ Revised | 2026-11-18 | not recorded | Replaces "HCE everywhere + optional NNUE" |
| ADR-008 | Playwright engine suite is desktop-only | ✅ Accepted | 2026-11-17 | not recorded | Mobile E2E is targeted |
| ADR-009 | Align the React versions of web and native | ⬜ To decide | — | not recorded | Phase 1 |
| ADR-010 | iOS 16.4 minimum for both apps | ⬜ To decide | — | not recorded | Consistency with Tailwind 4 |
| ADR-011 | Zero-scroll screen architecture (`home` → `setup` where `humanVsBot`, `humanVsHumanLocal` and `lab` are drawn without a board → `board` locked to `100dvh`, in the style of *Xiangqi One*) on mobile and desktop: three primary actions plus a "More" menu on the landing screen; a one-line evaluation strip on mobile in `board` (when `aids.engineBanner` is on), a fixed action bar of at least 44 px and superimposed drawers (*bottom sheets*) for moves, graph, laboratory aids, review and options, extensible for `ADR-017` and outside `--board-chrome` | ✅ Accepted | 2026-11-18 | partial | `W-15`–`W-18`, [`mobile-web-ux-remediation-strategy.md`](../explanation/mobile-web-ux-remediation-strategy.md); model reused in phase 2 (`apps/mobile`) |
| ADR-012 | Installable PWA | ⬜ Deferred | — | not recorded | After G4 |
| ADR-013 | Monitoring (Sentry or equivalent) | ⬜ To decide | — | not recorded | Phase 4, opt-in |
| ADR-014 | Application identifiers and branding | ⬜ To decide | — | not recorded | Phase 2 |
| ADR-015 | Vendor `tranbaocuongwp-wq/co-tuong` (`engine/` v0.8.2, `6ce53dd`, MIT) into `packages/rust-engine` on Web/Android/iOS, with the §2.5.2 fixes and a 1-indexed UCI façade; reject `atopx/chessai` (a `xqwlight` derivative, GPL-2.0) and `hezhaoyun/xiangqi_rust` | ✅ Accepted | 2026-11-18 | partial | Roadmap §2.5.2, `C-16`, `C-17` |
| ADR-016 | Integrate ChessDB and the custom API on mobile, and feature ChessDB on iOS for grandmaster-level analysis, with an offline fallback to `rust` | ✅ Accepted | 2026-11-18 | not recorded | Roadmap §0.3, `P-12` |
| ADR-017 | Defer tactical, opening and endgame pattern detection until after the multi-platform roadmap ([`pattern-detection-design.md`](../roadmap/deferred/pattern-detection-design.md)), while adopting its anti-debt guardrails from phases 0–4: a pure TypeScript core in `packages/core`, overlay tokens and primitives in `packages/design`, Vite+Metro portability, *clean-room* data, no blocker on `G0`–`G4` | ✅ Accepted | 2026-11-18 | not recorded | Roadmap §1.3, §2.3, §2.5.3, §4.5, §7.2 |
| ADR-018 | Do not freeze the product as "client-only forever": accounts (possibly mandatory), paid features, and user and problem databases remain open directions outside phases 0–4. Any introduction requires a dedicated decision, an update to `AGENTS.md` and the matching legal update | ✅ Accepted | 2026-11-18 | not recorded | Roadmap §0.4, §2.6, `AGENTS.md` §1 |
| ADR-019 | Original application code is **proprietary**: `LICENSE` notice at the root, `UNLICENSED` metadata; third-party licences and rights unchanged | ✅ Accepted | 2026-11-18 | partial | Project owner's choice; `C-00`; no invented attribution or transfer of rights; qualified review of the GPL distribution still required (roadmap §7.2) |
| ADR-020 | Split `G0` into three honest sub-gates: `G0-Auto` (CI plus visual), `G0-Android` (real Chrome Android), `G0-Safari` (real Safari on iPhone/iPad, marked `BLOCKED` / `NOT RUN` for lack of a physical iPhone, never replaced by emulated WebKit); allow the phase-1 extraction with no web UX impact (`C-01` → `C-14`, `C-16`, `C-17`) on a green standard CI while keeping the overall `G0` open | ✅ Accepted | 2026-11-18 | partial | Roadmap §1.3, Web Android and Web Safari test plans |
| ADR-021 | Freeze the local Web fallback chain at three levels: `fairy-stockfish` (WASM) → `rust` (WASM worker) → `fallback-evaluator.ts` (pure TypeScript, main thread, no WASM). The Rust worker replaces the TypeScript evaluator as the fallback of the Fairy-Stockfish worker (real failures: 1.6/13 MB payloads, NNUE download, timeout, decoding OOM), but the TypeScript evaluator remains the last resort when WASM or `Worker` is unavailable or the Rust worker fails in turn — it is neither removed nor "replaced" by `C-17`. No effect on native, where Rust is FFI and outside the WASM domain | ✅ Accepted | 2026-11-22 | partial | Roadmap §0.3, §2.5.1, `C-17` |
| ADR-022 | Keep live analysis running during the game, **including the modes where no aid is displayed** (`humanVsBot`, `humanVsHumanLocal`): it does not serve the display but the evaluation dictionary the game review reads. Turning analysis off outside `analysis` mode, with a review computed on demand after the game, remains an open option **subject to a quality measurement** with the light engines `fairy-stockfish-hce` / `fairy-stockfish-nnue`; it is not decided here. Assumed consequence: the memory cost of permanent analysis (128 MiB per instance) is not reduced by this decision | ✅ Accepted | 2026-11-23 | recorded | [`ADR-022`](./ADR-022-live-analysis-for-review.md), [`revue-evaluations-en-direct.md`](../explanation/revue-evaluations-en-direct.md), roadmap §0.5 |
| ADR-023 | Free the opponent worker at the end of every game and let the bot's own engine judge a draw it may claim or accept | ⬜ Proposed | — | not recorded | Open question named by [`ADR-022`](./ADR-022-live-analysis-for-review.md) §4; assess with the memory measurements in [`memoire-moteurs-wasm.md`](../explanation/memoire-moteurs-wasm.md) |
| ADR-024 | Localise the built-in historical-games catalogue: the 13 games of `memorable-games-data.ts` are French editorial content today (titles, annotations, historical context), outside the `TranslationDictionary`; they join the i18n layer once a lot is opened for them | ⬜ Open | 2026-11-23 | recorded | [`ADR-024`](./ADR-024-editorial-catalogue-localisation.md); work item in [`deferred/editorial-catalogue-localisation.md`](../roadmap/deferred/editorial-catalogue-localisation.md); `AGENTS.md` §5.3 and §0.11 bis |
| ADR-025 | **Documentation governance.** Every fact has exactly one owner, and a document that cites a fact links to its owner instead of copying it. The graph invariants — each relative link resolves, each file under `docs/` appears in the index, no badge contradicts `package.json`, no document cites a `localStorage` key the preference registry does not declare, no theme catalogue is copied — are enforced by one `bun test` suite that reads files as text (`src/tests/docs-integrity.test.ts`), not by a linter, a service or a review habit. A documentation-only pull request stays inert for the build but runs that suite directly via `bun test` without installing dependencies. The documentation under `docs/**` is French, with `AGENTS.md`, this register and the root `README.md` as stated exceptions | ✅ Accepted | 2026-11-23 | recorded | `docs/README.md` (charter), [§6](#6-documentation-governance-the-reasoning) below, `AGENTS.md` §6, `.github/ci/code-scope.ts` |
| ADR-026 | Maintain a local interactive design reference and the owner's validated visual direction for new designs, distinct from existing application behaviour | ↩️ §2 superseded by ADR-028; static HTML format superseded by ADR-030 (§1 direction preserved) | 2026-11-24 | recorded | [`ADR-026`](./ADR-026-visual-design-reference.md); dropdown chevron spacing accepted |
| ADR-027 | Host the application's reusable React component library in `src/modules/ui-primitives` (Option A) with leaf-module, token, focus, and API conventions; defer `@xiangqi-forge/ui` (Option B) unless a second consumer appears | ↩️ Superseded by ADR-030 (Option B reopened) | 2026-12-02 | recorded | [`ADR-027`](./ADR-027-component-library-home.md), [`plan-bibliotheque-composants.md`](../roadmap/archive/plan-bibliotheque-composants.md) |
| ADR-028 | Publish the interactive design reference on `design.xiangqiforge.com` behind Cloudflare Access via a dedicated third Worker (`xiangqi-forge-design`), keeping `design-system.html` as the single source of truth and `ADR-026` §1 visual choices unchanged | ↩️ Static workflow superseded by ADR-030 (subdomain & Access retained) | 2026-12-04 | recorded | [`ADR-028`](./ADR-028-design-system-online-publication.md); supersedes `ADR-026` §2; issue #171 |
| ADR-029 | Replace Vitest with `bun test` (Bun `1.5.0`) and drop the manual `pure`/`dom` split (`vitest-projects.ts`), keeping a single `--parallel --isolate=global` command and documenting suspended coverage thresholds (`statements`, `branches`) under `TD-002` | ✅ Accepted | 2026-12-19 | recorded | [`ADR-029`](./ADR-029-bun-test-runner-and-single-suite.md), [`TD-002`](../reference/dette-technique.md), PR #299 |
| ADR-030 | Migrate the design reference to compiled client-side SPA `apps/design-system/` (Option 3A), reopen `ADR-027` Option B with `@xiangqi-forge/ui` (`packages/ui/`, Option 1A), preserve target visuals without overwriting them with older app UI, deploy selectively to `design.alpha.xiangqiforge.com`, verify via HTTP + SHA-256 without rollback jobs (Option 4A), and unify promotion in `promote.yml` with strict independence (Option 2B) | ✅ Accepted | 2026-12-21 | recorded | [`ADR-030`](./ADR-030-design-system-compiled-app.md), [`plan-design-system-spa.md`](../roadmap/archive/plan-design-system-spa.md) |
| ADR-031 | Keep `e2e-engine` on a single CI runner (reject 2-runner Playwright sharding for billed-minute cost and CI/ruleset complexity; rely on in-suite optimizations) | ✅ Accepted | 2026-12-22 | recorded | [`ADR-031`](./ADR-031-no-e2e-engine-ci-sharding.md), `ci-cd-architecture.md` §7 |

Six decisions are still open — `ADR-009`, `ADR-010`, `ADR-012`, `ADR-013`, `ADR-014` and `ADR-024` —
plus `ADR-023`, proposed. `ADR-009` to `ADR-014` carry no revision condition because none has been
argued yet: a decision opens with a file, not with a promise.

## 2. One file per decision

A decision file is written when the *why* needs more than the register line. It follows five
sections, in this order:

```markdown
# Decision ADR-0NN — <title in one line>

**Date**: YYYY-MM-DD · **Status**: ✅ Accepted | ⬜ Proposed | ↩️ Superseded by ADR-0MM ·
**Supersedes**: ADR-0NN, or nothing

## 1. Decision
What is decided, in one paragraph, without hedging.

## 2. What was rejected, and why
Every option considered, with the argument that removed it. An empty section here means the
file has nothing to add to the register line.

## 3. Revision condition
The measurement, event or threshold that makes this decision wrong and reopens it.

## 4. What this decision does not settle
The neighbouring questions left open, each naming the decision or document that owns it.

## 5. References
Documents, commits, analyses and tests that support the decision.
```

**Accepted decisions are immutable.** Correcting a typo is fine; changing the substance is not.
A decision that no longer holds is superseded: write a new file, set `Supersedes:` to the old
identifier, and change the old file's status to `↩️ Superseded by ADR-0MM`. The reason a decision
was taken is worth more after it stops being true.

**A new decision gets a file in the same change that introduces it.** A decision taken without its
argument written down is how this register arrived with a majority of lines carrying
`not recorded`.

## 3. What is not a decision

A decision explains *why a choice was made between options*. It is not:

* a **task** — `W-15`, `C-03`, `P-12` are work items, owned by a roadmap in `docs/roadmap/current/`;
* a **gate** — `G0`, `G0-Android` are checkpoints, owned by the test plans;
* a **specification** — what the application does belongs in a product reference document, and none exists yet;
* a **measurement** — a figure with no choice attached belongs in an analysis under
  `docs/explanation/`.

## 4. Identifier code

The repository uses short prefixes for work items and gates. They are listed here because no other
document owns them; the roadmaps are French and temporary, this register is not.

| Prefix | Meaning | Example | Owner |
|---|---|---|---|
| `ADR-` | Architecture decision record (this folder) | `ADR-019` | this register |
| `C-` | Phase 1 core extraction task | `C-16` | multi-platform roadmap |
| `W-` | Web responsive work item | `W-15` | multi-platform roadmap |
| `N-` | Native (Android/iOS) work item | `N-02` | multi-platform roadmap |
| `P-` | Platform-wide feature task | `P-12` | multi-platform roadmap |
| `R-` | Rust engine task | `R-01` | multi-platform roadmap |
| `M-` | Manual mobile test case, in `docs/how-to/` | `M-29` | test plans |
| `G` | Gate: `G0`–`G4`, with `G0-Auto`, `G0-Android`, `G0-Safari` | `G0-Android` | test plans |
| `F` | Mobile web audit finding (archived plan) | `F1` | archive, frozen |
| `WA-UX-` | Usability defect found on a real device | `WA-UX-003` | roadmap |
| `SEO-`, `LEG-`, `SEC-`, `PERF-`, `OPS-`, `A11Y-` | Pre-publication checklist item | `LEG-03` | [`pre-publication-checklist.md`](../how-to/pre-publication-checklist.md) |
| `TD` | Test device in the mobile plans — not used: the plans write `D1`…`D7`, kept as device identifiers and distinct from the decision identifiers they used to collide with | `D3` | test plans |

## 5. Migration map from the former `D` identifiers

Before this register existed, decisions were numbered `D0`…`D23` inside roadmap §10. The prefix
changed, the number did not: `D22` is `ADR-022`. Documents that are **not** rewritten are:

* `docs/roadmap/archive/responsive-mobile-chrome-safari-plan.md` — an archived plan. Rewriting it
  would falsify what was written at the time; it mentions `D1`–`D8`, which map one-to-one to
  `ADR-001`–`ADR-008` through this table. Its `D` identifiers are decisions, never test devices.
* `docs/how-to/*` — their `D1`…`D7` are **test devices**, never decisions. The same holds for
  the `D` device rows of `docs/how-to/mobile-test-plan.md` §3.
* Four other collisions, each left alone on purpose: a **hexadecimal colour** (`#D7D1C7`, in
  `design-system.md`), an **ECO opening code** (`'D12'`, in `pattern-detection-design.md`), the
  **Cloudflare `D1` database** (in `server-features-and-accounts.md`) and the **`W-*` / `C-*` task
  identifiers**, which never used a `D` prefix. A mechanical replacement that ignores these four
  corrupts a colour, an opening code and an infrastructure name — it did, once.
* Pull-request bodies and commit messages already written keep the `D` form.

| Former | Current | Former | Current |
|---|---|---|---|
| `D0` | `ADR-000` | `D12` | `ADR-012` |
| `D1` | `ADR-001` | `D13` | `ADR-013` |
| `D2` | `ADR-002` | `D14` | `ADR-014` |
| `D3` | `ADR-003` | `D15` | `ADR-015` |
| `D4` | `ADR-004` | `D16` | `ADR-016` |
| `D5` | `ADR-005` | `D17` | `ADR-017` |
| `D6` | `ADR-006` | `D18` | `ADR-018` |
| `D7` | `ADR-007` | `D19` | `ADR-019` |
| `D8` | `ADR-008` | `D20` | `ADR-020` |
| `D9` | `ADR-009` | `D21` | `ADR-021` |
| `D10` | `ADR-010` | `D22` | `ADR-022` |
| `D11` | `ADR-011` | `D23` | `ADR-023` |
| — | — | `D24` | `ADR-024` |

## 6. Documentation governance: the reasoning

`ADR-025` in one line is a rule; this section is why it was needed, in the form §2 asks of a
decision file: what was rejected, what would reopen it, and what it leaves open.

### What was rejected

* **A review habit.** "Check that the link resolves" was the rule before, and it failed quietly:
  three versions of React, Vite and Vitest were announced wrong in the badges, the README listed
  four board themes while the code declared ten, and the pre-publication checklist named storage
  keys that no longer existed while omitting three that did. None of those was a moment of
  carelessness; each was a copy that outlived its owner.
* **A prose rule in `AGENTS.md` alone.** A rule an agent is asked to remember is a rule that
  competes with every other rule. The invariants that matter are now executable, so a violation
  fails a check instead of an argument.
* **A Markdown linter.** The failures above are not style failures: a linter validates syntax, not
  whether a number matches `package.json` or a key matches the preference registry.
* **Importing the source modules into the test.** Rejected on evidence: `import`ing
  `preferences/registry.ts` from a Node test fails (`ERR_MODULE_NOT_FOUND`, the module aliases are
  not resolved), so the suite reads files as text, following the precedent of
  `src/tests/workflow-runner-image.test.ts`.
* **Letting a documentation-only pull request skip every check.** The classifier that keeps a
  Markdown edit from building the bundle would also have skipped the one suite that reads Markdown,
  so a broken link would have gone green. The suite now runs on its own, without installing the
  workspace, directly via `bun test src/tests/docs-integrity.test.ts src/tests/issue-templates.test.ts`.

### Revision condition

This decision is reopened if the suite starts failing for reasons unrelated to documentation — a
test that cries wolf gets deleted, and deleting it would restore the status quo — or if the
repository gains a documentation site, at which point the build of that site becomes the owner of
the link check and `src/tests/docs-integrity.test.ts` becomes redundant.

### What this decision does not settle

* **The root `README.md` language — settled, not by this decision.** It stays English: the owner
  confirmed on 2026-11-23 that a public project page in English is what he wants, so the charter now
  carries it as a third stated exception (§0.11 bis of `AGENTS.md`) instead of calling it a
  contradiction. `ADR-025` does not own that choice; it only stopped misreporting it.
* **Where a product reference lives.** `ADR-025` does not create one; the register's §3 notes that no
  specification document exists yet, and `docs/reference/` is where it would go.
* **The sound gain on touch devices** and the other open items of the settings refactor belong to
  `PREF-02` and the settings-refactor roadmap, not here.
