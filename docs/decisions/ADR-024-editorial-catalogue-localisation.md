# Decision ADR-024 — Localise the built-in historical-games catalogue

**Date**: 2026-11-23 · **Status**: ⬜ Open · **Supersedes**: nothing ·
**Scope**: intention recorded; no work scheduled.

## 1. Decision

The built-in historical-games catalogue — the 13 games of
`src/modules/game-database/memorable-games-data.ts` — is **French editorial content today** and must
be **localised into the eight supported languages** in the future. Its titles, annotations, historical
context and result labels are user-visible text in a single language, on a product whose interface
exists in eight.

Nothing is scheduled. This file records the intention, so that a future lot has a decision to
attach to instead of reopening the question from scratch.

## 2. What was rejected, and why

| Option | Why it is not kept today |
|---|---|
| **Leave the catalogue French for good** | It is the only French-only surface left in an eight-language product. A German or Vietnamese user reads French prose in the middle of a translated interface. Acceptable as a temporary state, not as a destination. |
| **Machine-translate the 13 games now** | The text is historical and editorial, with proper names, dynastic references and technical vocabulary (`长将`, `屏风马`). Translation errors there are not cosmetic: they misstate a game's history. It would also violate `AGENTS.md` §5.3, which requires a real translation rather than a fallback. |
| **Remove the editorial prose and keep only the moves** | The annotation is the product: a bare score of moves is a database, not a curated library. Removing it would delete the feature to avoid translating it. |
| **Move the catalogue out of the repository to an external service** | Introduces a runtime dependency and a network call for content that is currently bundled and works offline. Not impossible, but a separate architectural decision. |

## 3. Revision condition

The decision reopens — and becomes a schedulable lot — when **either** of these holds:

* a ninth language is added to `SUPPORTED_LANGUAGES`, at which point French-only editorial content
  becomes a visible consistency gap rather than a known limitation;
* a user-facing feature (search, filtering by category, a "games by country" view) starts reading
  catalogue text that is not a game title, since that text would then be shown outside the eight
  translations.

## 4. What this decision does not settle

* **The shape of the data.** Splitting each game into one file per language, keeping one file with
  eight parallel fields, or moving the catalogue into `TranslationDictionary` are all open. The third
  is the most disruptive: the catalogue is data, not UI copy, and `TranslationDictionary` is typed for
  interface strings.
* **Who translates.** Seeded translation, external translator or a hybrid. The README states that a
  missing key never falls back to another language, so a partial translation is not an option.
* **The legal status of the annotations.** [`provenance.md`](../architecture/provenance.md) §4 records
  that the references of the scores and the status of the annotations are not sufficiently
  established. Translating a text whose rights are unclear multiplies the exposure. Provenance is a
  prerequisite, not a parallel track.
* **Whether the category labels follow.** `packages/core/src/game-database/catalog.ts` holds six French
  category labels (`'Toutes les parties'`, `'Études & Finales anciennes'`, …) returned by
  `getCategories()`. They are a second, smaller instance of the same problem and belong to the same
  lot.

## 5. References

* Content: `src/modules/game-database/memorable-games-data.ts` (13 games, French prose, quarantined
  outside `packages/core` by `C-02`).
* Rule today: `AGENTS.md` §5.3 (the editorial exception) and §0.11 bis (documentation language).
* Guardrail: `src/tests/module-boundaries.test.ts` keeps the catalogue out of the pure package.
* Provenance: [`provenance.md`](../architecture/provenance.md) §4.
* Planned work: [`deferred/editorial-catalogue-localisation.md`](../roadmap/deferred/editorial-catalogue-localisation.md).
