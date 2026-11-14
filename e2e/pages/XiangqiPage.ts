/**
 * Provides reusable Playwright locators and actions for the Xiangqi Forge interface.
 *
 * @packageDocumentation
 */

import { Page, Locator, expect } from '@playwright/test';
import type { AnalysisCapture, DisplayChange } from '../support/engine-traffic';

export class XiangqiPage {
  readonly page: Page;
  readonly boardSvg: Locator;
  readonly gameModeToggle: Locator;
  readonly pvePanel: Locator;
  readonly pveResignBtn: Locator;
  readonly pveDrawBtn: Locator;
  readonly pveClaimDraw60Btn: Locator;
  readonly pveStartBtn: Locator;
  readonly pvpPanel: Locator;
  readonly pvpStartBtn: Locator;
  readonly pvpClaimDraw60Btn: Locator;
  readonly gameOverModal: Locator;
  readonly gameOverTitle: Locator;
  readonly btnFlipBoard: Locator;
  readonly btnFirstMove: Locator;
  readonly btnPrevMove: Locator;
  readonly btnNextMove: Locator;
  readonly btnLastMove: Locator;
  readonly btnPlayPause: Locator;
  readonly moveHistoryTable: Locator;
  readonly btnOpenDatabase: Locator;
  readonly btnOpenImport: Locator;
  readonly pgnModal: Locator;
  readonly tabDatabase: Locator;
  readonly tabImport: Locator;
  readonly pgnModalClose: Locator;
  readonly searchGameInput: Locator;
  readonly btnLoadDatabaseGame: Locator;
  readonly pgnTextarea: Locator;
  readonly btnSubmitPgn: Locator;
  readonly pgnErrorBanner: Locator;
  readonly selectedSquareHighlight: Locator;
  readonly kingInCheckWarning: Locator;
  readonly boardArea: Locator;
  readonly evaluationBar: Locator;
  readonly evaluationGraph: Locator;
  readonly bestMoveArrow: Locator;
  readonly engineStatusBar: Locator;
  readonly btnOpenEngineSettings: Locator;
  readonly btnApplyEngineSettings: Locator;

  constructor(page: Page) {
    this.page = page;
    this.boardSvg = page.getByTestId('xiangqi-board-svg');
    this.gameModeToggle = page.getByTestId('game-mode-toggle');
    this.pvePanel = page.getByTestId('pve-panel');
    this.pveResignBtn = page.getByTestId('pve-resign-btn');
    this.pveDrawBtn = page.getByTestId('pve-draw-btn');
    this.pveClaimDraw60Btn = page.getByTestId('pve-claim-draw-60-btn');
    this.pveStartBtn = page.getByTestId('pve-start-btn');
    this.pvpPanel = page.getByTestId('pvp-panel');
    this.pvpStartBtn = page.getByTestId('pvp-start-btn');
    this.pvpClaimDraw60Btn = page.getByTestId('pvp-claim-draw-60-btn');
    this.gameOverModal = page.getByTestId('game-over-modal');
    this.gameOverTitle = page.getByTestId('game-over-title');
    this.btnFlipBoard = page.getByTestId('btn-flip-board');
    this.btnFirstMove = page.getByTestId('btn-first-move');
    this.btnPrevMove = page.getByTestId('btn-prev-move');
    this.btnNextMove = page.getByTestId('btn-next-move');
    this.btnLastMove = page.getByTestId('btn-last-move');
    this.btnPlayPause = page.getByTestId('btn-play-pause');
    this.moveHistoryTable = page.getByTestId('move-history-table');
    this.btnOpenDatabase = page.getByTestId('btn-open-database');
    this.btnOpenImport = page.getByTestId('btn-open-import');
    this.pgnModal = page.getByTestId('pgn-modal');
    this.tabDatabase = page.getByTestId('tab-database');
    this.tabImport = page.getByTestId('tab-import');
    this.pgnModalClose = page.getByTestId('pgn-modal-close');
    this.searchGameInput = page.getByTestId('search-game-input');
    this.btnLoadDatabaseGame = page.getByTestId('btn-load-database-game');
    this.pgnTextarea = page.getByTestId('pgn-textarea');
    this.btnSubmitPgn = page.getByTestId('btn-submit-pgn');
    this.pgnErrorBanner = page.getByTestId('pgn-error-banner');
    this.selectedSquareHighlight = page.getByTestId('selected-square-highlight');
    this.kingInCheckWarning = page.getByTestId('king-in-check-warning');
    this.boardArea = page.getByTestId('board-area');
    this.evaluationBar = page.getByTestId('evaluation-bar');
    this.evaluationGraph = page.getByTestId('evaluation-graph');
    this.bestMoveArrow = page.getByTestId('engine-best-move-arrow');
    this.engineStatusBar = page.getByTestId('engine-status-bar');
    this.btnOpenEngineSettings = page.getByTestId('btn-open-engine-settings');
    this.btnApplyEngineSettings = page.getByTestId('engine-settings-apply');
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.boardSvg).toBeVisible();
  }

  getIntersection(col: number, row: number): Locator {
    return this.page.getByTestId(`intersection-${col}-${row}`);
  }

  async clickIntersection(col: number, row: number) {
    await this.getIntersection(col, row).click({ force: true });
  }

  /**
   * Plays a move by clicking the source square and then target square.
   */
  async playMove(fromCol: number, fromRow: number, toCol: number, toRow: number) {
    await this.clickIntersection(fromCol, fromRow);
    await this.clickIntersection(toCol, toRow);
  }

  /**
   * Switches game mode via the header dropdown.
   */
  async selectGameMode(mode: 'analysis' | 'pve' | 'pvp' | 'ai_vs_ai') {
    await this.gameModeToggle.click();
    const option = this.page.getByTestId(`game-mode-option-${mode}`);
    await expect(option).toBeVisible();
    await option.click();
  }

  /** FEN of the position currently on the board. */
  async displayedFen(): Promise<string> {
    return (await this.boardArea.getAttribute('data-fen')) ?? '';
  }

  /**
   * Walks the loaded game from its first to its last position and returns the FEN
   * of each one, indexed by ply. Leaves the board on the starting position.
   */
  async collectPositionFens(): Promise<string[]> {
    if (await this.btnPrevMove.isEnabled()) {
      await this.btnFirstMove.click();
    }
    await expect(this.boardArea).toHaveAttribute('data-ply', '0');
    const fens = [await this.displayedFen()];

    while (await this.btnNextMove.isEnabled()) {
      await this.btnNextMove.click();
      await expect(this.boardArea).toHaveAttribute('data-ply', String(fens.length));
      fens.push(await this.displayedFen());
    }

    await this.btnFirstMove.click();
    await expect(this.boardArea).toHaveAttribute('data-ply', '0');
    return fens;
  }

  /** Selects an analysis engine in the engine settings dialog and applies it. */
  async switchEngine(mode: 'fairy-hce' | 'fairy-nnue') {
    await this.btnOpenEngineSettings.click();
    await this.page.getByTestId(`engine-mode-${mode}`).click();
    await this.btnApplyEngineSettings.click();
    await expect(this.btnApplyEngineSettings).not.toBeVisible();
  }

  /**
   * Starts recording every change of the displayed position and of the evaluation
   * bar, each with the instant it happened. Read the recording with
   * `displayChanges`.
   */
  async watchEvaluationBar(): Promise<void> {
    await this.page.evaluate(
      (ids) => {
        const changes: DisplayChange[] = [];
        window.__displayChanges = changes;
        const board = document.querySelector(`[data-testid="${ids.boardArea}"]`);
        const bar = document.querySelector(`[data-testid="${ids.bar}"]`);
        if (!board || !bar) throw new Error('board area or evaluation bar not found');

        let lastBar = '';
        new MutationObserver(() => {
          const fen = board.getAttribute('data-fen');
          if (fen) changes.push({ atMs: performance.now(), kind: 'position', fen });
        }).observe(board, { attributes: true, attributeFilter: ['data-fen'] });

        new MutationObserver(() => {
          const fen = bar.getAttribute('data-evaluated-fen');
          const score = bar.getAttribute('data-score-red');
          if (!fen || !score || `${fen}|${score}` === lastBar) return;
          lastBar = `${fen}|${score}`;
          changes.push({ atMs: performance.now(), kind: 'bar', fen, scoreRed: Number(score) });
        }).observe(bar, { attributes: true, attributeFilter: ['data-evaluated-fen', 'data-score-red'] });
      },
      { boardArea: 'board-area', bar: 'evaluation-bar' }
    );
  }

  /** Changes recorded since `watchEvaluationBar` was called, oldest first. */
  async displayChanges(): Promise<DisplayChange[]> {
    return this.page.evaluate(() => [...(window.__displayChanges ?? [])]);
  }

  /**
   * Reads, in a single step, everything the interface shows about the analysis and
   * the engine traffic recorded so far (see `recordEngineTraffic`).
   */
  async captureAnalysis(): Promise<AnalysisCapture> {
    const testIds = {
      boardArea: 'board-area',
      bar: 'evaluation-bar',
      graph: 'evaluation-graph',
      arrow: 'engine-best-move-arrow',
      status: 'engine-status-bar',
    };

    return this.page.evaluate((ids) => {
      const attribute = (testId: string, name: string): string | null =>
        document.querySelector(`[data-testid="${testId}"]`)?.getAttribute(name) ?? null;

      const barFen = attribute(ids.bar, 'data-evaluated-fen');
      const barScore = attribute(ids.bar, 'data-score-red');

      return {
        fen: attribute(ids.boardArea, 'data-fen') ?? '',
        ply: Number(attribute(ids.boardArea, 'data-ply') ?? -1),
        bar: barFen && barScore ? { fen: barFen, scoreRed: Number(barScore) } : null,
        arrow: attribute(ids.arrow, 'data-uci') || null,
        graph: JSON.parse(attribute(ids.graph, 'data-evaluations') ?? '[]') as (number | null)[],
        searching: attribute(ids.status, 'data-searching') === 'true',
        traffic: [...(window.__engineTraffic ?? [])],
      };
    }, testIds);
  }
}
