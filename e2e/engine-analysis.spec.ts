/**
 * Verifies engine analysis displayed by the application against traffic from the real engine workers.
 *
 * @packageDocumentation
 */

import { test, expect } from '@playwright/test';
import { XiangqiPage } from './pages/XiangqiPage';
// The two thresholds under test, read from the application so that they are not
// repeated here. This file has no dependency: it is safe to load outside a browser.
import {
  ANALYSIS_DISPLAY_MAX_WAIT_MS,
  ANALYSIS_DISPLAY_MIN_DEPTH,
} from '../src/modules/engine/analysis-display';
import {
  attributionErrors,
  prematureBarReadings,
  reconstructSearches,
  recordDisplayChanges,
  recordEngineTraffic,
  searchesOf,
  type AnalysisCapture,
  type EngineName,
  type EngineSearch,
} from './support/engine-traffic';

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
    await xiangqi.goto();
  });

  /** Polls the interface until `isReached`, and returns the capture that satisfied it. */
  async function captureWhen(
    description: string,
    isReached: (capture: AnalysisCapture, searches: EngineSearch[]) => boolean,
    timeout = 20_000
  ): Promise<AnalysisCapture> {
    let capture: AnalysisCapture | undefined;
    await expect
      .poll(
        async () => {
          capture = await xiangqi.captureAnalysis();
          return isReached(capture, reconstructSearches(capture.traffic));
        },
        { message: description, timeout, intervals: [100] }
      )
      .toBe(true);
    return capture!;
  }

  /** The engine has started reporting on `fen` (its search may still be running). */
  const hasReportedOn =
    (fen: string, engine?: EngineName) =>
    (_capture: AnalysisCapture, searches: EngineSearch[]): boolean =>
      searchesOf(searches, fen).some(
        (search) => search.scoresRed.length > 0 && (!engine || search.engine === engine)
      );

  /**
   * The interface shows an evaluation of the displayed position. The first reports
   * of a search are not shown, so this comes later than `hasReportedOn`.
   */
  const showsDisplayedPosition = (capture: AnalysisCapture): boolean => capture.bar?.fen === capture.fen;

  /** The engine has finished analysing the displayed position and the interface shows it. */
  const hasFinishedDisplayedPosition = (capture: AnalysisCapture, searches: EngineSearch[]): boolean => {
    const last = searchesOf(searches, capture.fen).at(-1);
    return !!last && last.bestMove !== null && !capture.searching && capture.bar?.fen === capture.fen;
  };

  /** Asserts that the interface shows the final result of the last search of the displayed position. */
  function expectFinalVerdictDisplayed(capture: AnalysisCapture) {
    const search = searchesOf(reconstructSearches(capture.traffic), capture.fen).at(-1)!;
    const finalScore = search.scoresRed.at(-1);

    expect(search.scoresRed.length, 'the engine reported on the displayed position').toBeGreaterThan(0);
    expect(capture.bar, 'evaluation bar').toEqual({ fen: capture.fen, scoreRed: finalScore });
    expect(capture.graph[capture.ply], 'evaluation graph, displayed position').toBe(finalScore);
    expect(capture.arrow, 'best-move arrow').toBe(search.firstMoves.at(-1));
  }

  test('shows what the engine concluded about the starting position', async () => {
    const capture = await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);

    const searches = reconstructSearches(capture.traffic);
    expect(searches.map((search) => search.engine)).toEqual(['hce']);
    expect(capture.ply).toBe(0);
    expectFinalVerdictDisplayed(capture);
    expect(capture.graph.slice(1).every((value) => value === null)).toBe(true);
  });

  test('moving to the next move while the engine is still thinking keeps each evaluation with its own position', async () => {
    const fens = await xiangqi.collectPositionFens();
    await captureWhen('the starting position has an evaluation on screen', showsDisplayedPosition);

    await xiangqi.btnNextMove.click();

    // Immediately after the move: nothing of the previous position may be shown as the new one's.
    const justAfter = await xiangqi.captureAnalysis();
    expect(justAfter.ply).toBe(1);
    expect(attributionErrors(justAfter, fens)).toEqual([]);

    const settled = await captureWhen('analysis of the second position is complete', hasFinishedDisplayedPosition);
    const searches = reconstructSearches(settled.traffic);

    // The scenario really interrupted the first analysis.
    expect(searchesOf(searches, fens[0]!).some((search) => search.stopped)).toBe(true);
    expect(attributionErrors(settled, fens)).toEqual([]);
    expect(settled.graph[0]).not.toBeNull();
    expectFinalVerdictDisplayed(settled);
  });

  test('holding the arrow keys through the game never gives a position the evaluation of another one', async ({ page }) => {
    const fens = await xiangqi.collectPositionFens();
    expect(fens.length).toBeGreaterThan(10);
    const lastPly = fens.length - 1;

    const look = async (): Promise<AnalysisCapture> => {
      const capture = await xiangqi.captureAnalysis();
      expect(attributionErrors(capture, fens)).toEqual([]);
      return capture;
    };

    await captureWhen('the starting position has an evaluation on screen', showsDisplayedPosition);

    // Arrow key held down: six positions in a row, faster than the engine is consulted.
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    expect((await look()).ply).toBe(6);
    await captureWhen('position 6 has an evaluation on screen', showsDisplayedPosition);
    await look();

    // Back three positions, again without pausing.
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
    expect((await look()).ply).toBe(3);
    await captureWhen('position 3 has an evaluation on screen', showsDisplayedPosition);
    await look();

    // Jump to the end of the game and let the engine finish there.
    await xiangqi.btnLastMove.click();
    expect((await look()).ply).toBe(lastPly);
    const settled = await captureWhen('analysis of the last position is complete', hasFinishedDisplayedPosition);
    expect(attributionErrors(settled, fens)).toEqual([]);
    expectFinalVerdictDisplayed(settled);

    const searches = reconstructSearches(settled.traffic);
    const analysedPlies = fens.flatMap((fen, ply) => (searchesOf(searches, fen).length > 0 ? [ply] : []));
    const skippedPlies = fens.flatMap((fen, ply) => (searchesOf(searches, fen).length === 0 ? [ply] : []));

    // The scenario really interrupted analyses and really skipped positions.
    expect(searches.filter((search) => search.stopped).length).toBeGreaterThanOrEqual(2);
    expect(analysedPlies).toEqual(expect.arrayContaining([0, 3, 6, lastPly]));
    expect(skippedPlies.length).toBeGreaterThan(0);

    // Analysed positions have a value, positions the engine never saw have none.
    for (const ply of [0, 3, 6, lastPly]) expect(settled.graph[ply], `position ${ply}`).not.toBeNull();
    for (const ply of skippedPlies) expect(settled.graph[ply], `position ${ply}`).toBeNull();
  });

  /** The two thresholds of the display, with 50 ms for the imprecision of the recording. */
  const displayLimits = {
    minDepth: ANALYSIS_DISPLAY_MIN_DEPTH,
    maxWaitMs: ANALYSIS_DISPLAY_MAX_WAIT_MS,
    toleranceMs: 50,
  };

  test('the evaluation bar skips the first, unreliable reports of the engine when the page is opened', async () => {
    // The engine is still being downloaded and started when the position is displayed.
    const settled = await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);
    const searches = reconstructSearches(settled.traffic);
    const search = searchesOf(searches, settled.fen).at(-1)!;
    const readings = (await xiangqi.displayChanges()).filter((change) => change.kind === 'bar');

    // The engine really started with shallow reports, and the bar took fewer
    // values than the engine sent.
    expect(search.depths.some((depth) => depth < ANALYSIS_DISPLAY_MIN_DEPTH)).toBe(true);
    expect(readings.length).toBeGreaterThan(0);
    expect(readings.length).toBeLessThan(search.scoresRed.length);

    expect(prematureBarReadings(readings, searches, displayLimits)).toEqual([]);
    expectFinalVerdictDisplayed(settled);
  });

  test('the evaluation bar skips the first, unreliable reports of the engine on a new position', async () => {
    await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);
    const mark = (await xiangqi.displayChanges()).length;

    await xiangqi.btnNextMove.click();
    const settled = await captureWhen('analysis of the second position is complete', hasFinishedDisplayedPosition);
    const searches = reconstructSearches(settled.traffic);
    const search = searchesOf(searches, settled.fen).at(-1)!;
    const readings = (await xiangqi.displayChanges()).slice(mark).filter((change) => change.kind === 'bar');

    // The engine really started with shallow reports, and the bar took fewer
    // values than the engine sent.
    expect(search.depths.some((depth) => depth < ANALYSIS_DISPLAY_MIN_DEPTH)).toBe(true);
    expect(readings.length).toBeGreaterThan(0);
    expect(readings.length).toBeLessThan(search.scoresRed.length);

    expect(prematureBarReadings(readings, searches, displayLimits)).toEqual([]);

    // The bar was not moved by anything else than this position's own analysis.
    expect(readings.every((reading) => reading.fen === settled.fen)).toBe(true);
    expectFinalVerdictDisplayed(settled);
  });

  test('the evaluation bar takes a first value, then the conclusion of the engine, instead of following every depth', async () => {
    // Most values the bar may take while a position is analysed with the default
    // settings: one shown for want of a better one when the engine is slow to reach
    // the minimum depth, the first one from that depth, and the conclusion.
    const maxReadingsPerPosition = 3;

    // The starting position, analysed while the engine starts, then four more.
    let settled = await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);
    const fens = [settled.fen];
    for (let ply = 1; ply <= 4; ply++) {
      await xiangqi.btnNextMove.click();
      settled = await captureWhen(`analysis of position ${ply} is complete`, hasFinishedDisplayedPosition);
      expectFinalVerdictDisplayed(settled);
      fens.push(settled.fen);
    }
    expect(new Set(fens).size).toBe(fens.length);

    const searches = reconstructSearches(settled.traffic);
    const changes = await xiangqi.displayChanges();
    let mostScoresReported = 0;
    for (const fen of fens) {
      const readings = changes.filter((change) => change.kind === 'bar' && change.fen === fen);
      const reports = searchesOf(searches, fen).at(-1)!.scoresRed;
      mostScoresReported = Math.max(mostScoresReported, new Set(reports).size);

      expect(readings.length, `values taken by the bar for ${fen}`).toBeGreaterThan(0);
      expect(readings.length, `values taken by the bar for ${fen}`).toBeLessThanOrEqual(maxReadingsPerPosition);
    }

    // On one position at least, the engine reported more scores than the bar may take.
    expect(mostScoresReported).toBeGreaterThan(maxReadingsPerPosition);
  });

  test('coming back to a position the engine has finished analysing shows its verdict at once, without a new analysis', async ({ page }) => {
    const first = await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);
    await xiangqi.btnNextMove.click();
    const second = await captureWhen('analysis of the second position is complete', hasFinishedDisplayedPosition);
    expect(second.fen).not.toBe(first.fen);
    const mark = (await xiangqi.displayChanges()).length;

    await xiangqi.btnPrevMove.click();
    const back = await xiangqi.captureAnalysis();
    expect(back.ply).toBe(0);
    expect(back.searching).toBe(false);
    expect(back.bar).toEqual(first.bar);
    expect(back.arrow).toBe(first.arrow);

    await xiangqi.btnNextMove.click();
    const forth = await xiangqi.captureAnalysis();
    expect(forth.ply).toBe(1);
    expect(forth.searching).toBe(false);
    expect(forth.bar).toEqual(second.bar);
    expect(forth.arrow).toBe(second.arrow);

    // Well past the delay after which a search would have started.
    await page.waitForTimeout(1000);
    const later = await xiangqi.captureAnalysis();
    const searches = reconstructSearches(later.traffic);
    expect(searchesOf(searches, first.fen)).toHaveLength(1);
    expect(searchesOf(searches, second.fen)).toHaveLength(1);
    expect(later.bar).toEqual(second.bar);
    expectFinalVerdictDisplayed(later);

    // The bar went to each verdict in one step.
    const readings = (await xiangqi.displayChanges()).slice(mark).filter((change) => change.kind === 'bar');
    expect(readings.map(({ fen, scoreRed }) => ({ fen, scoreRed }))).toEqual([first.bar, second.bar]);
  });

  test('coming back to a position whose analysis was interrupted completes it', async () => {
    const fens = await xiangqi.collectPositionFens();
    await captureWhen('the starting position has an evaluation on screen', showsDisplayedPosition);
    await xiangqi.btnNextMove.click();
    await captureWhen('analysis of the second position is complete', hasFinishedDisplayedPosition);

    await xiangqi.btnPrevMove.click();
    const justBack = await xiangqi.captureAnalysis();
    expect(justBack.ply).toBe(0);
    // The value obtained before the interruption is shown at once.
    expect(justBack.bar?.fen).toBe(fens[0]);
    expect(attributionErrors(justBack, fens)).toEqual([]);

    const settled = await captureWhen('analysis of the starting position is complete', hasFinishedDisplayedPosition);
    const searches = searchesOf(reconstructSearches(settled.traffic), fens[0]!);
    expect(searches.some((search) => search.stopped)).toBe(true);
    expect(searches.at(-1)?.stopped).toBe(false);
    expectFinalVerdictDisplayed(settled);
  });

  test('changing engine during an analysis hands the position over to the new engine', async () => {
    const fens = await xiangqi.collectPositionFens();
    await captureWhen('the first engine reports on the starting position', hasReportedOn(fens[0]!, 'hce'));

    await xiangqi.switchEngine('fairy-nnue');
    await expect(xiangqi.engineStatusBar).toContainText('Fairy NNUE');

    const handedOver = await captureWhen(
      'the new engine reports on the starting position and the bar shows its score',
      (capture, searches) => {
        const nnue = searchesOf(searches, fens[0]!).filter((search) => search.engine === 'nnue').at(-1);
        return !!nnue && nnue.scoresRed.length > 0 && capture.bar?.scoreRed === nnue.scoresRed.at(-1);
      },
      30_000
    );
    const hceSearch = searchesOf(reconstructSearches(handedOver.traffic), fens[0]!).find(
      (search) => search.engine === 'hce'
    )!;
    // The switch really happened mid-analysis, and the engine being left was stopped.
    expect(hceSearch.stopped).toBe(true);
    expect(hceSearch.bestMove).not.toBeNull();
    expect(attributionErrors(handedOver, fens)).toEqual([]);

    // The new engine keeps following the game.
    await xiangqi.btnNextMove.click();
    const followed = await captureWhen('the new engine reports on the second position', hasReportedOn(fens[1]!, 'nnue'));
    expect(searchesOf(reconstructSearches(followed.traffic), fens[1]!).every((search) => search.engine === 'nnue')).toBe(true);

    // And switching back, again mid-analysis, works the same way.
    await xiangqi.switchEngine('fairy-hce');
    await expect(xiangqi.engineStatusBar).toContainText('Fairy HCE');
    const back = await captureWhen('the first engine reports on the second position', hasReportedOn(fens[1]!, 'hce'), 30_000);
    expect(attributionErrors(back, fens)).toEqual([]);
  });

  /** The engine has analysed the displayed position to the end, whether or not anything shows it. */
  const hasAnalysedDisplayedPosition = (capture: AnalysisCapture, searches: EngineSearch[]): boolean => {
    const last = searchesOf(searches, capture.fen).at(-1);
    return !!last && last.bestMove !== null && last.scoresRed.length > 0;
  };

  /** Asserts that nothing on screen tells what the engine thinks of the position. */
  async function expectNoAnalysisAid(capture: AnalysisCapture) {
    await expect(xiangqi.evaluationBar).toHaveCount(0);
    await expect(xiangqi.bestMoveArrow).toHaveCount(0);
    await expect(xiangqi.evaluationGraph).toHaveCount(0);
    await expect(xiangqi.engineStatusBar).toHaveCount(0);
    expect(capture.bar).toBeNull();
    expect(capture.arrow).toBeNull();
    expect(capture.graph).toEqual([]);
  }

  test('a game against the computer shows no evaluation bar, best-move arrow or evaluation graph', async ({ page }) => {
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();

    await xiangqi.selectGameMode('pve');
    await expectNoAnalysisAid(await xiangqi.captureAnalysis());

    await page.getByTestId('pve-diff-easy').click();
    await xiangqi.pveStartBtn.click();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });

    // The engine does have an opinion on the position the player is looking at.
    const playing = await captureWhen('the position after the computer\'s move is analysed', hasAnalysedDisplayedPosition);
    expect(playing.ply).toBe(2);
    await expectNoAnalysisAid(playing);

    // Looking back at an earlier position of the game shows nothing either.
    await xiangqi.btnPrevMove.click();
    await expectNoAnalysisAid(await xiangqi.captureAnalysis());
  });

  test('a two-player game shows no evaluation bar, best-move arrow or evaluation graph', async ({ page }) => {
    await xiangqi.selectGameMode('pvp');
    await expectNoAnalysisAid(await xiangqi.captureAnalysis());

    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();

    const playing = await captureWhen('the position after the first move is analysed', hasAnalysedDisplayedPosition);
    expect(playing.ply).toBe(1);
    await expectNoAnalysisAid(playing);
  });

  test('the evaluation bar, best-move arrow and evaluation graph are back in analysis mode and in a computer-vs-computer game', async () => {
    await xiangqi.selectGameMode('pve');
    await expect(xiangqi.evaluationBar).toHaveCount(0);

    await xiangqi.selectGameMode('analysis');
    const analysed = await captureWhen('analysis of the displayed position is complete', hasFinishedDisplayedPosition);
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
    await expect(xiangqi.bestMoveArrow).toHaveCount(1);
    expectFinalVerdictDisplayed(analysed);

    await xiangqi.selectGameMode('ai_vs_ai');
    await expect(xiangqi.evaluationBar).toBeVisible();
    await expect(xiangqi.evaluationGraph).toBeVisible();
  });

  test('changing engine while the AI is thinking does not stop the AI from playing', async ({ page }) => {
    await xiangqi.selectGameMode('pve');
    // Longest thinking time, so that the engine is changed while the AI is still computing.
    await page.getByTestId('pve-diff-expert').click();
    await xiangqi.pveStartBtn.click();

    // Red central cannon; the AI (Black) starts thinking.
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toBeVisible();
    const fenAfterFirstMove = await xiangqi.displayedFen();
    await captureWhen('the AI search has started', hasReportedOn(fenAfterFirstMove, 'hce'));

    await xiangqi.switchEngine('fairy-nnue');

    // The engine being left finishes the move it was computing.
    await expect(page.getByTestId('move-black-1')).toBeVisible({ timeout: 15_000 });
    const afterAiMove = reconstructSearches((await xiangqi.captureAnalysis()).traffic);
    const firstAiSearch = searchesOf(afterAiMove, fenAfterFirstMove).find((search) => search.engine === 'hce')!;
    expect(firstAiSearch.bestMove).not.toBeNull();

    // Red advances its left edge pawn; the AI must answer again, now with the new engine.
    await xiangqi.playMove(0, 3, 0, 4);
    await expect(page.getByTestId('move-red-2')).toBeVisible();
    const fenAfterSecondMove = await xiangqi.displayedFen();
    await expect(page.getByTestId('move-black-2')).toBeVisible({ timeout: 25_000 });

    const searches = reconstructSearches((await xiangqi.captureAnalysis()).traffic);
    const secondAiSearch = searchesOf(searches, fenAfterSecondMove).at(-1);
    expect(secondAiSearch?.engine).toBe('nnue');
    expect(secondAiSearch?.bestMove).not.toBeNull();
  });
});
