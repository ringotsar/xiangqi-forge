import { Page, Locator, expect } from '@playwright/test';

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
}
