# Decision ADR-022 — Keep live analysis running to populate the review's evaluations

**Date**: 2026-11-23 · **Status**: ✅ Accepted · **Supersedes**: nothing ·
**Scope**: current behaviour kept; turning analysis off outside `analysis` mode is **deferred**,
not cancelled.

## 1. Decision

The analysis engine keeps evaluating the displayed position during a game, **in every game mode**,
including the modes where no aid is displayed (`humanVsBot`, `humanVsHumanLocal`). The reason is
not the display: it is the evaluation dictionary that the game review reads afterwards
(`getReliableEvaluations()`, passed to `generateGameReview`).

Turning analysis off in those modes, with a review computed on demand after the game, remains an
**open option**, subject to a measurement (§3).

## 2. What was rejected, and why

| Option | Why it is not kept today |
|---|---|
| **Turn analysis off outside `analysis` mode** | The review would fall back entirely on `evaluateXiangqiStatic`, which only sees material already captured (see [`revue-evaluations-en-direct.md`](../explanation/revue-evaluations-en-direct.md)). Nearly every move is then classified "best", and accuracy hovers near 100 %: a wrong measurement presented as a result. |
| **On-demand review: one pass with a large engine** | Not rejected on substance — it is the alternative still to be investigated. It becomes the target if the small live engine does not give a reliable review, or if one pass with the large engine does better at an acceptable cost. Rejected **for now**, for lack of data to decide. |
| **Fall back on the bot's own evaluations** | Covers only the positions where the bot has thought, with its settings rather than the analysis settings. Not enough as a primary source. |

## 3. Revision condition

The decision is re-examined when **the quality of a small engine's live evaluations has been
compared with a single post-game analysis by a large engine**. The question is whether a small live
engine produces enough for a reliable end-of-game review; if the answer is no, or if the memory cost
of permanent analysis outweighs the benefit, the single post-game pass becomes the target.

The shape of that measurement is not settled by this decision, and neither is its deadline: it will
be taken later, once the rest of the plan has shipped.

## 4. What this decision does not settle

* How many engine instances are alive at the end of a game, nor their release: see `ADR-023`
  (proposed).
* The fate of analysis in `humanVsHumanLocal` beyond the review: no aid is displayed there, but the
  dictionary is filled through the same path.
* The memory cost of the choice. It is real — 128 MiB reserved per instance, plus the hash table,
  plus one worker per build after a switch — and documented in
  [`memoire-moteurs-wasm.md`](../explanation/memoire-moteurs-wasm.md); it is not arbitrated here.

## 5. References

* Code: `src/App.tsx` (mounts `useEngineAnalysis`, with `enabled` tied to the screen alone),
  `src/modules/engine/useEngineAnalysis.ts` (`reliableByFenRef`, `getReliableEvaluations`),
  `packages/core/src/game-review/accuracy.ts` (`generateGameReview`, fallback
  `evaluateXiangqiStatic`).
* Historical behaviour: the aids were hidden in commit `be0c6b5f` (« positions are still evaluated
  in the background in those modes, because the end-of-game review and the bot's draw decisions read
  those evaluations »).
