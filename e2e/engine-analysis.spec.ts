/**
 * Verifies engine analysis displayed by the application against traffic from the real engine workers.
 *
 * @packageDocumentation
 */

import { test, expect } from './support/fixtures';
import { XiangqiPage } from './pages/XiangqiPage';
// The two thresholds under test, read from the application so that they are not
// repeated here. This file has no dependency: it is safe to load outside a browser.
import {
  ANALYSIS_DISPLAY_MAX_WAIT_MS,
  ANALYSIS_DISPLAY_MIN_DEPTH,
  ENGINE_SETTINGS_STORAGE_KEY,
} from '@xiangqi-forge/core/engine';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { SAMPLE_GAMES } from '../src/modules/game-database';
import {
  attributionErrors,
  prematureBarReadings,
  opponentSearchesOf,
  reconstructSearches,
  recordDisplayChanges,
  recordEngineTraffic,
  searchesOf,
  type AnalysisCapture,
  type EngineName,
  type EngineSearch,
} from './support/engine-traffic';

// Guarantee real Fairy-Stockfish WASM even if this spec is executed under another project name.
test.use({ useRealEngine: true });

/** Polls the interface until `isReached`, and returns the capture that satisfied it. */
async function captureWhen(
  xiangqi: XiangqiPage,
  description: string,
  isReached: (capture: AnalysisCapture, searches: EngineSearch[]) => boolean,
  timeout = 20_000,
): Promise<AnalysisCapture> {
  let capture: AnalysisCapture | undefined;
  await expect
    .poll(
      async () => {
        capture = await xiangqi.captureAnalysis();
        return isReached(capture, reconstructSearches(capture.traffic));
      },
      { message: description, timeout, intervals: [100] },
    )
    .toBe(true);
  if (!capture) {
    throw new Error(`No analysis capture recorded for: ${description}`);
  }
  return capture;
}

/** The analysis engine has started reporting on `fen` (its search may still be running). */
const hasReportedOn =
  (fen: string, engine?: EngineName) =>
  (_capture: AnalysisCapture, searches: EngineSearch[]): boolean =>
    searchesOf(searches, fen).some(
      (search) => search.scoresRed.length > 0 && (!engine || search.engine === engine),
    );

/**
 * The interface shows an evaluation of the displayed position. The first reports
 * of a search are not shown, so this comes later than `hasReportedOn`.
 */
const showsDisplayedPosition = (capture: AnalysisCapture): boolean =>
  capture.bar?.fen === capture.fen;

/** The engine has finished analysing the displayed position and the interface shows it. */
const hasFinishedDisplayedPosition = (
  capture: AnalysisCapture,
  searches: EngineSearch[],
): boolean => {
  const last = searchesOf(searches, capture.fen).at(-1);
  // A stopped search also answers `bestmove`, so it is not a finished one. On the way back to an
  // interrupted position, its partial score is shown before the new search is announced.
  return (
    !!last &&
    last.bestMove !== null &&
    !last.stopped &&
    !capture.searching &&
    capture.bar?.fen === capture.fen
  );
};

/** The engine has analysed the displayed position to the end, whether or not anything shows it. */
const hasAnalysedDisplayedPosition = (
  capture: AnalysisCapture,
  searches: EngineSearch[],
): boolean => {
  const last = searchesOf(searches, capture.fen).at(-1);
  return !!last && last.bestMove !== null && last.scoresRed.length > 0;
};

/** Asserts that the interface shows the final result of the last search of the displayed position. */
function expectFinalVerdictDisplayed(capture: AnalysisCapture) {
  const search = searchesOf(reconstructSearches(capture.traffic), capture.fen).at(-1);
  if (!search) {
    throw new Error(`No engine search recorded for FEN: ${capture.fen}`);
  }
  const finalScore = search.scoresRed.at(-1);

  expect(search.scoresRed.length, 'the engine reported on the displayed position').toBeGreaterThan(
    0,
  );
  expect(capture.bar, 'evaluation bar').toEqual({ fen: capture.fen, scoreRed: finalScore });
  expect(capture.graph[capture.ply], 'evaluation graph, displayed position').toBe(finalScore);
  expect(capture.arrow, 'best-move arrow').toBe(search.firstMoves.at(-1));
}

/** Asserts that nothing on screen tells what the engine thinks of the position. */
async function expectNoAnalysisAid(xiangqi: XiangqiPage, capture: AnalysisCapture) {
  await expect(xiangqi.evaluationBar).toHaveCount(0);
  await expect(xiangqi.bestMoveArrow).toHaveCount(0);
  await expect(xiangqi.evaluationGraph).toHaveCount(0);
  await expect(xiangqi.engineStatusBar).toHaveCount(0);
  expect(capture.bar).toBeNull();
  expect(capture.arrow).toBeNull();
  expect(capture.graph).toEqual([]);
}

/**
 * The two thresholds of the display, with 50 ms for the imprecision of the recording.
 */
const DISPLAY_LIMITS = {
  minDepth: ANALYSIS_DISPLAY_MIN_DEPTH,
  maxWaitMs: ANALYSIS_DISPLAY_MAX_WAIT_MS,
  toleranceMs: 50,
};

/**
 * Deterministic FEN sequence of the default game (`SAMPLE_GAMES[0]`, `dan-ti-pao-classic`),
 * computed purely from `@xiangqi-forge/core` so no test triggers extra UI navigation clicks
 * while the real WASM worker is mounted.
 */
let cachedDefaultGameFens: readonly string[] | null = null;

function computeDefaultGameFens(): readonly string[] {
  const defaultGame = SAMPLE_GAMES[0];
  if (!defaultGame) {
    throw new Error('Missing default sample game (SAMPLE_GAMES[0])');
  }
  const parsed = parsePgn(defaultGame.pgn);
  if (parsed.errors.length > 0) {
    throw new Error(`Failed to parse default sample game PGN: ${parsed.errors.join('; ')}`);
  }
  const game = new XiangqiGame(parsed.initialFen);
  const fens = [game.getFen()];
  for (const node of parsed.mainLine) {
    const moved = game.makeMove(node.move.from, node.move.to);
    if (!moved) {
      throw new Error(`Failed to replay default game move ${node.rawMove} at ply ${node.ply}`);
    }
    fens.push(game.getFen());
  }
  return fens;
}

async function getDefaultPositionFens(xiangqi: XiangqiPage): Promise<readonly string[]> {
  if (cachedDefaultGameFens === null) {
    cachedDefaultGameFens = computeDefaultGameFens();
  }
  expect(await xiangqi.displayedFen()).toBe(cachedDefaultGameFens[0]);
  return cachedDefaultGameFens;
}

/**
 * These specs run the real Fairy-Stockfish engine (WebAssembly, in its Web Worker).
 * Engine results differ from one machine to the next, so no score is hard-coded:
 * each test compares what the interface displays with what the engine itself
 * reported, as recorded between the page and the worker.
 */
test.describe('Engine analysis with the real engine', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    await recordEngineTraffic(page);
    await recordDisplayChanges(page);
    xiangqi = new XiangqiPage(page);
    await page.addInitScript(() =>
      localStorage.setItem('xiangqi-forge_analysis_banner_v1', 'true'),
    );
    await xiangqi.goto();
  });

  test('verifies initial verdict, shallow-report filtering, bar cadence and cached revisits across plies 0–2', async ({
    page,
  }) => {
    const first =
      await test.step('ply 0 verdict and shallow-report filtering on initial load', async () => {
        const settled = await captureWhen(
          xiangqi,
          'analysis of the starting position is complete',
          hasFinishedDisplayedPosition,
        );
        const searches = reconstructSearches(settled.traffic);
        expect(searches.map((search) => search.engine)).toEqual(['fairy-stockfish-hce']);
        expect(settled.ply).toBe(0);
        expectFinalVerdictDisplayed(settled);
        expect(settled.graph.slice(1).every((value) => value === null)).toBe(true);

        const search = searchesOf(searches, settled.fen).at(-1);
        if (!search) {
          throw new Error(`No engine search recorded for starting FEN: ${settled.fen}`);
        }
        const readings = (await xiangqi.displayChanges()).filter((change) => change.kind === 'bar');
        // The engine really started with shallow reports, and the bar took fewer
        // values than the engine sent.
        expect(search.depths.some((depth) => depth < ANALYSIS_DISPLAY_MIN_DEPTH)).toBe(true);
        expect(readings.length).toBeGreaterThan(0);
        expect(readings.length).toBeLessThan(search.scoresRed.length);
        expect(prematureBarReadings(readings, searches, DISPLAY_LIMITS)).toEqual([]);
        return settled;
      });

    const second = await test.step('ply 1 shallow-report filtering and verdict', async () => {
      const mark = (await xiangqi.displayChanges()).length;
      await xiangqi.btnNextMove.click();
      const settled = await captureWhen(
        xiangqi,
        'analysis of the second position is complete',
        hasFinishedDisplayedPosition,
      );
      const searches = reconstructSearches(settled.traffic);
      const search = searchesOf(searches, settled.fen).at(-1);
      if (!search) {
        throw new Error(`No engine search recorded for ply 1 FEN: ${settled.fen}`);
      }
      const readings = (await xiangqi.displayChanges())
        .slice(mark)
        .filter((change) => change.kind === 'bar');

      expect(search.depths.some((depth) => depth < ANALYSIS_DISPLAY_MIN_DEPTH)).toBe(true);
      expect(readings.length).toBeGreaterThan(0);
      expect(readings.length).toBeLessThan(search.scoresRed.length);
      expect(prematureBarReadings(readings, searches, DISPLAY_LIMITS)).toEqual([]);
      // The bar was not moved by anything else than this position's own analysis.
      expect(readings.every((reading) => reading.fen === settled.fen)).toBe(true);
      expectFinalVerdictDisplayed(settled);
      return settled;
    });

    const third =
      await test.step('ply 2 verdict and bounded bar cadence across plies 0–2', async () => {
        // Most values the bar may take while a position is analysed with the default
        // settings: one shown for want of a better one when the engine is slow to reach
        // the minimum depth, the first one from that depth, and the conclusion.
        const maxReadingsPerPosition = 3;

        await xiangqi.btnNextMove.click();
        const settled = await captureWhen(
          xiangqi,
          'analysis of position 2 is complete',
          hasFinishedDisplayedPosition,
        );
        expectFinalVerdictDisplayed(settled);

        const fens = [first.fen, second.fen, settled.fen];
        expect(new Set(fens).size).toBe(fens.length);

        const searches = reconstructSearches(settled.traffic);
        const changes = await xiangqi.displayChanges();
        let mostScoresReported = 0;
        for (const fen of fens) {
          const readings = changes.filter((change) => change.kind === 'bar' && change.fen === fen);
          const lastSearch = searchesOf(searches, fen).at(-1);
          if (!lastSearch) {
            throw new Error(`No engine search recorded for FEN: ${fen}`);
          }
          mostScoresReported = Math.max(mostScoresReported, new Set(lastSearch.scoresRed).size);
          expect(readings.length, `values taken by the bar for ${fen}`).toBeGreaterThan(0);
          expect(readings.length, `values taken by the bar for ${fen}`).toBeLessThanOrEqual(
            maxReadingsPerPosition,
          );
        }

        // On one position at least, the engine reported more scores than the bar may take.
        expect(mostScoresReported).toBeGreaterThan(maxReadingsPerPosition);
        return settled;
      });

    await test.step('returning to finished positions shows cached verdict immediately without restarting search', async () => {
      expect(second.fen).not.toBe(first.fen);
      const mark = (await xiangqi.displayChanges()).length;

      await xiangqi.btnPrevMove.click();
      const backToSecond = await xiangqi.captureAnalysis();
      expect(backToSecond.ply).toBe(1);
      expect(backToSecond.searching).toBe(false);
      expect(backToSecond.bar).toEqual(second.bar);
      expect(backToSecond.arrow).toBe(second.arrow);

      await xiangqi.btnPrevMove.click();
      const backToFirst = await xiangqi.captureAnalysis();
      expect(backToFirst.ply).toBe(0);
      expect(backToFirst.searching).toBe(false);
      expect(backToFirst.bar).toEqual(first.bar);
      expect(backToFirst.arrow).toBe(first.arrow);

      await xiangqi.btnNextMove.click();
      const forthToSecond = await xiangqi.captureAnalysis();
      expect(forthToSecond.ply).toBe(1);
      expect(forthToSecond.searching).toBe(false);
      expect(forthToSecond.bar).toEqual(second.bar);
      expect(forthToSecond.arrow).toBe(second.arrow);

      // Well past EVALUATION_DEBOUNCE_MS (120 ms), after which a search would have started.
      await page.waitForTimeout(400);
      const later = await xiangqi.captureAnalysis();
      const searches = reconstructSearches(later.traffic);
      expect(searchesOf(searches, first.fen)).toHaveLength(1);
      expect(searchesOf(searches, second.fen)).toHaveLength(1);
      expect(searchesOf(searches, third.fen)).toHaveLength(1);
      expect(later.bar).toEqual(second.bar);
      expectFinalVerdictDisplayed(later);

      // The bar went to each verdict in one step.
      const readings = (await xiangqi.displayChanges())
        .slice(mark)
        .filter((change) => change.kind === 'bar');
      expect(readings.map(({ fen, scoreRed }) => ({ fen, scoreRed }))).toEqual([
        second.bar,
        first.bar,
        second.bar,
      ]);
    });
  });

  test('interrupting ply 0 keeps attribution intact and returning to it completes its analysis', async () => {
    const fens = await getDefaultPositionFens(xiangqi);
    const firstFen = fens[0];
    if (!firstFen) {
      throw new Error('Missing starting FEN');
    }

    await test.step('interrupting ply 0 keeps attribution intact while ply 1 finishes', async () => {
      await captureWhen(
        xiangqi,
        'the starting position has an evaluation on screen',
        showsDisplayedPosition,
      );

      await xiangqi.btnNextMove.click();

      // Immediately after the move: nothing of the previous position may be shown as the new one's.
      const justAfter = await xiangqi.captureAnalysis();
      expect(justAfter.ply).toBe(1);
      expect(attributionErrors(justAfter, fens)).toEqual([]);

      const settled = await captureWhen(
        xiangqi,
        'analysis of the second position is complete',
        hasFinishedDisplayedPosition,
      );
      const searches = reconstructSearches(settled.traffic);

      // The scenario really interrupted the first analysis.
      expect(searchesOf(searches, firstFen).some((search) => search.stopped)).toBe(true);
      expect(attributionErrors(settled, fens)).toEqual([]);
      expect(settled.graph[0]).not.toBeNull();
      expectFinalVerdictDisplayed(settled);
    });

    await test.step('returning to interrupted ply 0 shows partial score immediately and completes it', async () => {
      await xiangqi.btnPrevMove.click();
      const justBack = await xiangqi.captureAnalysis();
      expect(justBack.ply).toBe(0);
      // The value obtained before the interruption is shown at once.
      expect(justBack.bar?.fen).toBe(firstFen);
      expect(attributionErrors(justBack, fens)).toEqual([]);

      const settled = await captureWhen(
        xiangqi,
        'analysis of the starting position is complete',
        hasFinishedDisplayedPosition,
      );
      const searches = searchesOf(reconstructSearches(settled.traffic), firstFen);
      expect(searches.some((search) => search.stopped)).toBe(true);
      expect(searches.at(-1)?.stopped).toBe(false);
      expectFinalVerdictDisplayed(settled);
    });
  });

  test('holding the arrow keys through the game never gives a position the evaluation of another one', async ({
    page,
  }) => {
    const fens = await getDefaultPositionFens(xiangqi);
    expect(fens.length).toBeGreaterThan(10);
    const lastPly = fens.length - 1;

    const look = async (): Promise<AnalysisCapture> => {
      const capture = await xiangqi.captureAnalysis();
      expect(attributionErrors(capture, fens)).toEqual([]);
      return capture;
    };

    await captureWhen(
      xiangqi,
      'the starting position has an evaluation on screen',
      showsDisplayedPosition,
    );

    // Arrow key held down: six positions in a row, faster than the engine is consulted.
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    expect((await look()).ply).toBe(6);
    await captureWhen(xiangqi, 'position 6 has an evaluation on screen', showsDisplayedPosition);
    await look();

    // Back three positions, again without pausing.
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
    expect((await look()).ply).toBe(3);
    await captureWhen(xiangqi, 'position 3 has an evaluation on screen', showsDisplayedPosition);
    await look();

    // Jump to the end of the game and let the engine finish there.
    await xiangqi.btnLastMove.click();
    expect((await look()).ply).toBe(lastPly);
    const settled = await captureWhen(
      xiangqi,
      'analysis of the last position is complete',
      hasFinishedDisplayedPosition,
    );
    expect(attributionErrors(settled, fens)).toEqual([]);
    expectFinalVerdictDisplayed(settled);

    const searches = reconstructSearches(settled.traffic);
    const analysedPlies = fens.flatMap((fen, ply) =>
      searchesOf(searches, fen).length > 0 ? [ply] : [],
    );
    const skippedPlies = fens.flatMap((fen, ply) =>
      searchesOf(searches, fen).length === 0 ? [ply] : [],
    );

    // The scenario really interrupted analyses and really skipped positions.
    expect(searches.filter((search) => search.stopped).length).toBeGreaterThanOrEqual(2);
    expect(analysedPlies).toEqual(expect.arrayContaining([0, 3, 6, lastPly]));
    expect(skippedPlies.length).toBeGreaterThan(0);

    // Analysed positions have a value, positions the engine never saw have none.
    for (const ply of [0, 3, 6, lastPly])
      expect(settled.graph[ply], `position ${ply}`).not.toBeNull();
    for (const ply of skippedPlies) expect(settled.graph[ply], `position ${ply}`).toBeNull();
  });

  test('changing engine during an analysis hands the position over to the new engine', async () => {
    const fens = await getDefaultPositionFens(xiangqi);
    const firstFen = fens[0];
    const secondFen = fens[1];
    if (!firstFen || !secondFen) {
      throw new Error('Missing opening FENs');
    }

    await captureWhen(
      xiangqi,
      'the first engine reports on the starting position',
      hasReportedOn(firstFen, 'fairy-stockfish-hce'),
    );

    await xiangqi.switchEngine('fairy-stockfish-nnue');
    await expect(xiangqi.engineStatusBar).toContainText('Fairy NNUE');

    const handedOver = await captureWhen(
      xiangqi,
      'the new engine reports on the starting position and the bar shows its score',
      (capture, searches) => {
        const nnue = searchesOf(searches, firstFen)
          .filter((search) => search.engine === 'fairy-stockfish-nnue')
          .at(-1);
        return (
          !!nnue && nnue.scoresRed.length > 0 && capture.bar?.scoreRed === nnue.scoresRed.at(-1)
        );
      },
      30_000,
    );
    const hceSearch = searchesOf(reconstructSearches(handedOver.traffic), firstFen).find(
      (search) => search.engine === 'fairy-stockfish-hce',
    );
    if (!hceSearch) {
      throw new Error('Expected interrupted HCE search before handover');
    }
    // The switch really happened mid-analysis, and the engine being left was stopped.
    expect(hceSearch.stopped).toBe(true);
    expect(hceSearch.bestMove).not.toBeNull();
    expect(attributionErrors(handedOver, fens)).toEqual([]);

    // The new engine keeps following the game.
    await xiangqi.btnNextMove.click();
    const followed = await captureWhen(
      xiangqi,
      'the new engine reports on the second position',
      hasReportedOn(secondFen, 'fairy-stockfish-nnue'),
    );
    expect(
      searchesOf(reconstructSearches(followed.traffic), secondFen).every(
        (search) => search.engine === 'fairy-stockfish-nnue',
      ),
    ).toBe(true);

    // And switching back, again mid-analysis, works the same way.
    await xiangqi.switchEngine('fairy-stockfish-hce');
    await expect(xiangqi.engineStatusBar).toContainText('Fairy HCE');
    const back = await captureWhen(
      xiangqi,
      'the first engine reports on the second position',
      hasReportedOn(secondFen, 'fairy-stockfish-hce'),
      30_000,
    );
    expect(attributionErrors(back, fens)).toEqual([]);
  });

  test('changing engine while the bot is thinking neither stops it nor reconfigures it', async ({
    page,
  }) => {
    await xiangqi.selectGameMode('humanVsBot');
    // Longest thinking time, so that the engine is changed while the bot is still computing.
    await page.getByTestId('solo-difficulty-expert').click();
    await xiangqi.soloContinueBtn.click();
    await xiangqi.selectSoloResponsePace('0');
    await xiangqi.soloStartBtn.click();

    // Red central cannon; the bot (Black) starts thinking.
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    const fenAfterFirstMove = await xiangqi.displayedFen();
    await captureWhen(xiangqi, 'the bot search has started', (_capture, searches) =>
      opponentSearchesOf(searches, fenAfterFirstMove).some((search) => search.scoresRed.length > 0),
    );

    await xiangqi.switchEngine('fairy-stockfish-nnue');

    // The move being computed is finished by the engine that started it, uninterrupted.
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });
    const afterBotMove = reconstructSearches((await xiangqi.captureAnalysis()).traffic);
    const firstBotSearches = opponentSearchesOf(afterBotMove, fenAfterFirstMove);
    expect(firstBotSearches.map((search) => search.engine)).toEqual(['fairy-stockfish-hce']);
    expect(firstBotSearches[0]?.bestMove).not.toBeNull();
    expect(firstBotSearches[0]?.stopped).toBe(false);

    // Red advances its left edge pawn; the bot answers again, still with the engine
    // its match started with: applying settings never reconfigures a running bot
    // (the next match picks the new engine up).
    await xiangqi.playMove(0, 3, 0, 4);
    await expect(page.getByTestId('move-red-2')).toBeVisible();
    const fenAfterSecondMove = await xiangqi.displayedFen();
    await expect(page.getByTestId('move-black-2')).toBeVisible({ timeout: 25_000 });

    const searches = reconstructSearches((await xiangqi.captureAnalysis()).traffic);
    const secondBotSearches = opponentSearchesOf(searches, fenAfterSecondMove);
    expect(secondBotSearches.map((search) => search.engine)).toEqual(['fairy-stockfish-hce']);
    expect(secondBotSearches[0]?.bestMove).not.toBeNull();
  });

  test('the bot chooses its move on an engine of its own while the analysis follows the game', async ({
    page,
  }) => {
    await xiangqi.selectGameMode('humanVsBot');
    // A bot that chooses among several lines, and searches long enough for the
    // two searches of the same position to overlap.
    await page.getByTestId('solo-difficulty-hard').click();
    await xiangqi.soloContinueBtn.click();
    await xiangqi.selectSoloResponsePace('0');
    await xiangqi.soloStartBtn.click();

    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    const fenAfterFirstMove = await xiangqi.displayedFen();
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });

    const capture = await xiangqi.captureAnalysis();
    const searches = reconstructSearches(capture.traffic);

    // One search chose the move, and it ran to its end.
    const moveSearches = opponentSearchesOf(searches, fenAfterFirstMove);
    expect(moveSearches).toHaveLength(1);
    const moveSearch = moveSearches[0];
    if (!moveSearch) {
      throw new Error('Expected one opponent search');
    }
    expect(moveSearch.bestMove).not.toBeNull();
    expect(moveSearch.stopped).toBe(false);

    // The bot's own search settings reached the engine: its node, depth and time
    // limits, and its two lines.
    expect(moveSearch.go).toBe('go depth 14 nodes 150000 movetime 3000');
    const linesAsked = capture.traffic.filter(
      (entry) =>
        entry.role === 'opponent' && entry.direction === 'sent' && entry.text.includes('MultiPV'),
    );
    expect(linesAsked.map((entry) => entry.text)).toEqual(['setoption name MultiPV value 2']);

    // The application chooses among several candidate moves.
    expect(new Set(moveSearch.firstMoves).size).toBeGreaterThan(1);

    // The analysis searched the same position meanwhile, on its own worker.
    const analysis = searchesOf(searches, fenAfterFirstMove)[0];
    expect(analysis, 'analysis of the position the bot is thinking about').toBeDefined();
    if (!analysis) {
      throw new Error('Expected an analysis search on the position the bot is thinking about');
    }
    expect(analysis.startedAtMs).toBeLessThan(moveSearch.endedAtMs ?? 0);

    // The engine's own handicap option is never used: the move is chosen by the
    // application, so the analysis is never left with a reduced strength.
    const weakening = capture.traffic.filter(
      (entry) => entry.direction === 'sent' && entry.text.includes('Skill Level'),
    );
    expect(weakening).toEqual([]);

    // The opponent's engine is only ever asked about positions where the bot is to move.
    const opponentFens = searches
      .filter((search) => search.role === 'opponent')
      .map((search) => search.fen);
    expect(opponentFens).toEqual([fenAfterFirstMove]);
  });
});

test.describe('Mode-specific analysis visibility with real engine', () => {
  let xiangqi: XiangqiPage;

  test.beforeEach(async ({ page }) => {
    await recordEngineTraffic(page);
    await recordDisplayChanges(page);
    xiangqi = new XiangqiPage(page);
    await page.addInitScript(
      ({ storageKey, settings }) => {
        localStorage.setItem('xiangqi-forge_analysis_banner_v1', 'true');
        localStorage.setItem(storageKey, settings);
      },
      {
        storageKey: ENGINE_SETTINGS_STORAGE_KEY,
        settings: JSON.stringify({
          engineMode: 'fairy-stockfish-hce',
          multiPv: 1,
          depth: 8,
          searchTimeSeconds: 1,
          threads: 2,
          hashSizeMb: 64,
        }),
      },
    );
    await xiangqi.goto();
  });

  test('a game against the bot shows no evaluation bar, best-move arrow or evaluation graph', async ({
    page,
  }) => {
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();

    await xiangqi.selectGameMode('humanVsBot');
    await expect(xiangqi.boardArea).toHaveCount(0);
    await expect(xiangqi.evaluationBar).toHaveCount(0);

    await page.getByTestId('solo-difficulty-easy').click();
    await xiangqi.soloContinueBtn.click();
    await xiangqi.selectSoloResponsePace('0');
    await xiangqi.soloStartBtn.click();
    await expectNoAnalysisAid(xiangqi, await xiangqi.captureAnalysis());
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });

    // The engine does have an opinion on the position the player is looking at.
    const playing = await captureWhen(
      xiangqi,
      "the position after the bot's move is analysed",
      hasAnalysedDisplayedPosition,
    );
    expect(playing.ply).toBe(2);
    await expectNoAnalysisAid(xiangqi, playing);

    // Looking back at an earlier position of the game shows nothing either.
    await xiangqi.btnPrevMove.click();
    await expectNoAnalysisAid(xiangqi, await xiangqi.captureAnalysis());
  });

  test('a two-player game shows no evaluation bar, best-move arrow or evaluation graph', async ({
    page,
  }) => {
    await xiangqi.selectGameMode('humanVsHumanLocal');
    await expect(xiangqi.boardArea).toHaveCount(0);
    await xiangqi.humanVsHumanLocalStartBtn.click();
    await expectNoAnalysisAid(xiangqi, await xiangqi.captureAnalysis());

    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();

    const playing = await captureWhen(
      xiangqi,
      'the position after the first move is analysed',
      hasAnalysedDisplayedPosition,
    );
    expect(playing.ply).toBe(1);
    await expectNoAnalysisAid(xiangqi, playing);
  });

  test('the evaluation bar, best-move arrow and evaluation graph are back in analysis mode and in a bot-vs-bot game', async () => {
    await xiangqi.selectGameMode('humanVsBot');
    await expect(xiangqi.evaluationBar).toHaveCount(0);

    await xiangqi.selectGameMode('analysis');
    const analysed = await captureWhen(
      xiangqi,
      'analysis of the displayed position is complete',
      hasFinishedDisplayedPosition,
    );
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
    await expect(xiangqi.bestMoveArrow).toHaveCount(1);
    expectFinalVerdictDisplayed(analysed);

    await xiangqi.selectGameMode('botVsBot');
    await xiangqi.page.getByTestId('simulation-start').click();
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
  });
});
