/**
 * Provides reusable Playwright locators and actions for the Xiangqi Forge interface.
 *
 * @packageDocumentation
 */

import { Page, Locator, expect } from '@playwright/test';
import type { AnalysisCapture, DisplayChange } from '../support/engine-traffic';

/** All eight supported application languages exercised by layout/overflow checks. */
export const ALL_E2E_LANGUAGES = ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'] as const;

const LANGUAGE_BATCH_SIZE = Math.ceil(ALL_E2E_LANGUAGES.length / 2);

/** Splits the supported languages into two balanced batches for parallel E2E workers. */
export const E2E_LANGUAGE_BATCHES = [
  ALL_E2E_LANGUAGES.slice(0, LANGUAGE_BATCH_SIZE),
  ALL_E2E_LANGUAGES.slice(LANGUAGE_BATCH_SIZE),
] as const;

/**
 * Representative subset (long Latin strings + CJK glyphs) used for repeated keyboard-toggle
 * stability loops after layout overflow has been verified across all eight languages.
 */
export const REPRESENTATIVE_KEYBOARD_LANGUAGES: ReadonlySet<string> = new Set(['de', 'zh-CN']);

/** Waits until an animated dropdown or bottom sheet is open and has stopped moving. */
export async function waitForDropdownSettled(menu: Locator): Promise<void> {
  await expect(menu).toHaveAttribute('data-open', 'true');
  await menu.evaluate((element) =>
    Promise.all(
      element.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
}

/** Resizes the viewport and waits for resize/media-query state and layout frames to settle. */
export async function setViewportAndWait(
  page: Page,
  viewport: { width: number; height: number },
): Promise<void> {
  await page.setViewportSize(viewport);
  await expect
    .poll(() => page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight })), {
      intervals: [50],
    })
    .toEqual(viewport);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

export class XiangqiPage {
  readonly page: Page;
  readonly homeScreen: Locator;
  readonly homePlayBotBtn: Locator;
  readonly homeLabBtn: Locator;
  readonly homeAnalysisBtn: Locator;
  readonly homeMoreBtn: Locator;
  readonly homeMoreModal: Locator;
  readonly homeMorePlayLocalBtn: Locator;
  readonly homeMoreBotVsBotBtn: Locator;
  readonly homeMoreDatabaseBtn: Locator;
  readonly homeMoreImportBtn: Locator;
  readonly homeMoreCloseBtn: Locator;
  readonly homeSettingsBtn: Locator;
  readonly homeLicenseBtn: Locator;
  readonly setupScreen: Locator;
  readonly setupBoardPreview: Locator;
  readonly setupBackHomeBtn: Locator;
  readonly customCadenceModal: Locator;
  readonly sidebarGoHomeBtn: Locator;
  readonly boardSvg: Locator;
  readonly soloPanel: Locator;
  readonly soloResignBtn: Locator;
  readonly resignConfirmModal: Locator;
  readonly resignConfirmBtn: Locator;
  readonly resignConfirmCancelBtn: Locator;
  readonly soloDrawBtn: Locator;
  readonly soloClaimDraw60Btn: Locator;
  readonly soloDifficultyEasy: Locator;
  readonly soloSideRed: Locator;
  readonly soloStartBtn: Locator;
  readonly soloContinueBtn: Locator;
  readonly humanVsBotResumeChoiceDialog: Locator;
  readonly humanVsBotResumeChoiceContinueBtn: Locator;
  readonly humanVsBotResumeChoiceNewBtn: Locator;
  readonly soloSettingsBackBtn: Locator;
  readonly mobileHeader: Locator;
  readonly humanVsBotPauseBtn: Locator;
  readonly humanVsBotQuitBtn: Locator;
  readonly pauseVeil: Locator;
  readonly pauseResumeBtn: Locator;
  readonly homeSavedToast: Locator;
  readonly humanVsHumanLocalPanel: Locator;
  readonly humanVsHumanLocalStartBtn: Locator;
  readonly humanVsHumanLocalClaimDraw60Btn: Locator;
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
  readonly btnOpenLicense: Locator;
  readonly licenseModal: Locator;
  readonly engineSourceDownload: Locator;
  readonly btnApplyEngineSettings: Locator;
  readonly btnCancelEngineSettings: Locator;
  readonly mobileHeader: Locator;
  readonly mobileMenuButton: Locator;
  readonly mobileCloseButton: Locator;
  readonly sidebarBackdrop: Locator;
  readonly generalSettingsDialog: Locator;
  readonly engineSettingsDialog: Locator;
  readonly themeDialog: Locator;
  readonly themeFooter: Locator;
  readonly themeFooterStatus: Locator;

  constructor(page: Page) {
    this.page = page;
    this.themeDialog = page.getByTestId('theme-appearance-dialog');
    this.themeFooter = this.themeDialog.getByTestId('theme-footer');
    this.themeFooterStatus = this.themeFooter.getByTestId('theme-footer-status');
    this.homeScreen = page.getByTestId('home-screen');
    this.homePlayBotBtn = page.getByTestId('home-action-humanVsBot');
    this.homeLabBtn = page.getByTestId('home-action-lab');
    this.homeAnalysisBtn = page.getByTestId('home-action-analysis');
    this.homeMoreBtn = page.getByTestId('home-btn-more');
    this.homeMoreModal = page.getByTestId('home-more-modal');
    this.homeMorePlayLocalBtn = page.getByTestId('home-more-humanVsHumanLocal');
    this.homeMoreBotVsBotBtn = page.getByTestId('home-more-botVsBot');
    this.homeMoreDatabaseBtn = page.getByTestId('home-more-database');
    this.homeMoreImportBtn = page.getByTestId('home-more-import');
    this.homeMoreCloseBtn = page.getByTestId('home-more-close');
    this.homeSettingsBtn = page.getByTestId('home-more-settings');
    this.homeLicenseBtn = page.getByTestId('home-more-license');
    this.setupScreen = page.getByTestId('setup-screen');
    this.setupBoardPreview = page.getByTestId('setup-board-preview');
    this.setupBackHomeBtn = page.getByTestId('setup-back-home');
    this.customCadenceModal = page.getByTestId('custom-cadence-modal');
    this.sidebarGoHomeBtn = page.getByTestId('sidebar-go-home');
    this.boardSvg = page.getByTestId('xiangqi-board-svg');
    this.soloPanel = page.getByTestId('solo-panel');
    this.soloResignBtn = page.getByTestId('solo-resign-btn');
    this.resignConfirmModal = page.getByTestId('resign-confirm-modal');
    this.resignConfirmBtn = page.getByTestId('resign-confirm-btn');
    this.resignConfirmCancelBtn = page.getByTestId('resign-confirm-cancel-btn');
    this.soloDrawBtn = page.getByTestId('solo-draw-btn');
    this.soloClaimDraw60Btn = page.getByTestId('solo-claim-draw-60-btn');
    this.soloDifficultyEasy = page.getByTestId('solo-difficulty-easy');
    this.soloSideRed = page.getByTestId('solo-side-red');
    this.soloStartBtn = page.getByTestId('solo-start-btn');
    this.soloContinueBtn = page.getByTestId('solo-continue-btn');
    this.humanVsBotResumeChoiceDialog = page.getByTestId('humanVsBot-resume-choice-dialog');
    this.humanVsBotResumeChoiceContinueBtn = page.getByTestId('humanVsBot-resume-choice-continue');
    this.humanVsBotResumeChoiceNewBtn = page.getByTestId('humanVsBot-resume-choice-new');
    this.soloSettingsBackBtn = page.getByTestId('solo-settings-back-btn');
    this.mobileHeader = page.getByTestId('mobile-header');
    this.humanVsBotPauseBtn = page.getByTestId('btn-humanVsBot-pause');
    this.humanVsBotQuitBtn = page.getByTestId('btn-humanVsBot-quit');
    this.pauseVeil = page.getByTestId('mobile-pause-veil');
    this.pauseResumeBtn = page.getByTestId('btn-pause-resume');
    this.homeSavedToast = page.getByTestId('home-saved-toast');
    this.humanVsHumanLocalPanel = page.getByTestId('human-vs-human-local-panel');
    this.humanVsHumanLocalStartBtn = page.getByTestId('human-vs-human-local-start-btn');
    this.humanVsHumanLocalClaimDraw60Btn = page.getByTestId(
      'human-vs-human-local-claim-draw-60-btn',
    );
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
    this.btnOpenLicense = page.getByTestId('btn-open-license');
    this.licenseModal = page.getByTestId('license-modal');
    this.engineSourceDownload = page.getByTestId('download-gpl-zip');
    this.btnApplyEngineSettings = page.getByTestId('engine-settings-apply');
    this.btnCancelEngineSettings = page.getByTestId('engine-settings-cancel');
    this.mobileHeader = page.getByTestId('mobile-header');
    this.mobileMenuButton = page.getByTestId('btn-mobile-menu');
    this.mobileCloseButton = page.getByTestId('btn-mobile-close');
    this.sidebarBackdrop = page.getByTestId('sidebar-backdrop');
    this.generalSettingsDialog = page.getByTestId('general-settings-dialog');
    this.engineSettingsDialog = page.getByRole('dialog');
  }

  themeCategory(category: 'chinese' | 'western' | 'fantasy' | 'personalized'): Locator {
    return this.themeDialog.getByTestId(`theme-category-${category}`);
  }

  themePresets(): Locator {
    return this.themeDialog.getByTestId(/^theme-preset-/);
  }

  themePicker(kind: 'board' | 'piece'): Locator {
    return this.themeDialog.getByTestId(`theme-picker-${kind}`);
  }

  themePickerCurrent(kind: 'board' | 'piece'): Locator {
    return this.themePicker(kind).getByTestId(`theme-${kind}-current`);
  }

  /** Navigates to the zero-scroll landing screen (initial screen on load). */
  async gotoHome() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(this.homeScreen).toBeVisible();
  }

  /** Switches the interface language without reloading and waits for dictionary + fonts. */
  async selectLanguage(language: string, scope: Page | Locator = this.page) {
    await scope.getByTestId('language-selector-trigger').click();
    const option = this.page.getByTestId(`language-option-${language}`);
    // Below 640 px the list slides up from the bottom, and on WebKit a click can start mid-slide:
    // the press hits this option, the release hits its neighbour, and nothing gets selected.
    await waitForDropdownSettled(option.locator('..').locator('..'));
    await option.click();
    await expect(this.page.locator('html')).toHaveAttribute('lang', language);
    await this.page.evaluate(() => document.fonts.ready);
  }

  /** Navigates to the app and enters the analysis board workspace. */
  async goto() {
    // The app boots on the landing screen (D11 / W-15); board-focused specs enter
    // Analysis so the rendered board remains their readiness signal. Visual tests
    // separately wait for document.fonts.ready before capturing pixels.
    await this.gotoHome();
    await this.homeAnalysisBtn.click();
    await expect(this.boardSvg).toBeVisible();
  }

  /** Asserts that the viewport cannot scroll vertically or horizontally (D11 invariant). */
  async expectNoViewportScroll() {
    const metrics = await this.page.evaluate(() => {
      const root = document.documentElement;
      const body = document.body;
      const beforeY = window.scrollY;
      window.scrollTo(0, 200);
      const afterY = window.scrollY;
      if (afterY !== beforeY) {
        window.scrollTo(0, beforeY);
      }
      return {
        scrollHeight: root.scrollHeight,
        clientHeight: root.clientHeight,
        bodyScrollHeight: body.scrollHeight,
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        scrolledY: afterY,
      };
    });

    expect(
      metrics.scrollHeight,
      'document must not overflow viewport vertically',
    ).toBeLessThanOrEqual(metrics.clientHeight + 1);
    expect(
      metrics.bodyScrollHeight,
      'body must not overflow viewport vertically',
    ).toBeLessThanOrEqual(metrics.clientHeight + 1);
    expect(
      metrics.scrollWidth,
      'document must not overflow viewport horizontally',
    ).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(
      metrics.bodyScrollWidth,
      'body must not overflow viewport horizontally',
    ).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.scrolledY, 'window.scrollTo must not scroll the page').toBe(0);
  }

  getIntersection(col: number, row: number): Locator {
    return this.page.getByTestId(`intersection-${col}-${row}`);
  }

  async clickIntersection(col: number, row: number) {
    await this.getIntersection(col, row).click({ force: true });
  }

  /** Taps the painted board at a square's centre without forcing events through overlays. */
  async tapIntersection(col: number, row: number) {
    const intersection = this.getIntersection(col, row);
    await expect(intersection).toBeVisible();
    // Scroll the outer SVG instantaneously when a square sits outside the clear viewport
    // (accounting for the sticky mobile header); calling Playwright's scrollIntoViewIfNeeded()
    // directly on an SVGCircleElement can stall on WebKit's stability check while clocks tick.
    await intersection.evaluate((element) => {
      const header = document.querySelector('[data-testid="mobile-header"]');
      const headerRect = header?.getBoundingClientRect();
      const topInset =
        headerRect && headerRect.height > 0 && headerRect.top <= 0
          ? Math.max(0, headerRect.bottom)
          : 0;
      const rect = element.getBoundingClientRect();
      if (
        rect.top < topInset ||
        rect.bottom > window.innerHeight ||
        rect.left < 0 ||
        rect.right > window.innerWidth
      ) {
        (element.ownerSVGElement ?? element).scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: 'instant',
        });
      }
    });
    const box = await intersection.boundingBox();
    if (!box) throw new Error(`Intersection ${col},${row} has no visible geometry`);
    await this.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  }

  /**
   * Plays a move by clicking the source square and then target square.
   */
  /**
   * Confirms the resignation question opened by any resign button.
   *
   * Resigning asks before it ends the game, so a spec that resigns clicks the
   * surface's button, then this.
   */
  async confirmResign() {
    await expect(this.resignConfirmModal).toBeVisible();
    await this.resignConfirmBtn.click();
    await expect(this.resignConfirmModal).toHaveCount(0);
  }

  async playMove(fromCol: number, fromRow: number, toCol: number, toRow: number) {
    await this.clickIntersection(fromCol, fromRow);
    await this.clickIntersection(toCol, toRow);
  }

  /**
   * Opens a game mode from the landing screen (using the More sheet for secondary modes).
   */
  async openModeFromHome(
    mode: 'analysis' | 'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab',
  ) {
    if (mode === 'humanVsBot') {
      await this.homePlayBotBtn.click();
    } else if (mode === 'lab') {
      await this.homeLabBtn.click();
    } else if (mode === 'analysis') {
      await this.homeAnalysisBtn.click();
    } else {
      await this.homeMoreBtn.click();
      await this.page.getByTestId(`home-more-${mode}`).click();
    }
    // Every destination is a lazily loaded screen: waiting for it here means a caller may
    // probe `setupScreen.isVisible()` straight away without reading the fallback gap.
    await this.waitForTopLevelScreen();
  }

  /**
   * Waits until a top-level screen has actually mounted.
   *
   * The three screens and the sidebar are fetched on demand, so a click that changes screen
   * returns before the chunk has mounted: during that gap `home-screen`, `setup-screen` and
   * the board's sidebar are all absent, and the Suspense fallback stands in for them. An
   * `isVisible()` probe in that gap answers "neither", which is how `selectGameMode` used to
   * end up clicking a sidebar mode on a screen that was not there yet. Waiting for whichever
   * screen wins makes the probes below describe a state that exists.
   */
  async waitForTopLevelScreen() {
    await expect(
      this.homeScreen.or(this.setupScreen).or(this.page.locator('.app-shell[data-screen]')),
    ).toBeVisible();
  }

  /**
   * Switches game mode from any top-level screen (`board`, `setup`, or `home`).
   */
  async selectGameMode(mode: 'analysis' | 'humanVsBot' | 'humanVsHumanLocal' | 'botVsBot' | 'lab') {
    await this.waitForTopLevelScreen();
    if (await this.setupScreen.isVisible()) {
      const currentMode = await this.setupScreen.getAttribute('data-mode');
      if (currentMode === mode) return;
      await this.setupBackHomeBtn.click();
      await this.openModeFromHome(mode);
      return;
    }
    if (await this.homeScreen.isVisible()) {
      await this.openModeFromHome(mode);
      return;
    }
    // On mobile viewports (< lg) the sidebar is an off-canvas drawer; open it first if closed.
    if ((await this.mobileMenuButton.isVisible()) && !(await this.mobileCloseButton.isVisible())) {
      await this.mobileMenuButton.click();
      await expect(this.mobileCloseButton).toBeVisible();
    }
    const option = this.page.getByTestId(`sidebar-mode-${mode}`);
    await expect(option).toBeVisible();
    await option.click();
  }

  /**
   * One player's compartment root, independent of board orientation. The
   * shared compartment was renamed `captured-pieces-*` -> `player-compartment-*`
   * when it moved to `@xiangqi-forge/ui`; the root carries `data-camp` and
   * `data-position`, and the capture tokens live inside it.
   */
  capturedPieces(position: 'top' | 'bottom'): Locator {
    return this.page.getByTestId(`player-compartment-${position}`);
  }

  capturedTokens(position: 'top' | 'bottom'): Locator {
    return this.capturedPieces(position).getByTestId(/^captured-piece-token-/);
  }

  capturedToken(color: 'red' | 'black', type: string): Locator {
    return this.page.getByTestId(`captured-piece-token-${color}-${type}`);
  }

  /** The selected option of the open shared dropdown, for one `data-value`. */
  selectedOption(value: string): Locator {
    return this.page.locator(`[role="option"][data-value="${value}"][aria-selected="true"]`);
  }

  clock(color: 'red' | 'black'): Locator {
    return this.page.getByTestId(`clock-${color}`);
  }

  materialDiff(color: 'red' | 'black'): Locator {
    return this.page.getByTestId(`material-diff-${color}`);
  }

  /** Reads glyph paths, text and gradient colours without per-instance SVG IDs. */
  async pieceArtwork(location: 'board' | 'captured', color: 'red' | 'black', type: string) {
    const piece =
      location === 'board'
        ? this.boardSvg.getByTestId(`piece-${color}-${type}`).first()
        : this.capturedToken(color, type);
    return piece.evaluate((element) => ({
      paths: Array.from(element.querySelectorAll('path'), (path) => path.getAttribute('d')),
      text: Array.from(element.querySelectorAll('text'), (text) => text.textContent),
      colours: Array.from(element.querySelectorAll('radialGradient stop'), (stop) =>
        stop.getAttribute('stop-color'),
      ),
    }));
  }

  /** FEN of the position currently on the board. */
  async displayedFen(): Promise<string> {
    return (await this.boardArea.getAttribute('data-fen')) ?? '';
  }

  /** Selects an analysis engine in the engine settings dialog and applies it. */
  async switchEngine(mode: 'fairy-stockfish-hce' | 'fairy-stockfish-nnue') {
    await this.btnOpenEngineSettings.click();
    await this.page.getByTestId('settings-analysis-engine').click();
    await this.page.getByTestId(`engine-mode-${mode}`).click();
    await this.btnApplyEngineSettings.click();
    await expect(this.btnApplyEngineSettings).not.toBeVisible();
  }

  /** Changes of the displayed position and of the evaluation bar recorded so far (see `recordDisplayChanges`). */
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

  /** Opens the custom cadence combobox on the setup screen and selects an option by value. */
  async selectTimeControl(value: string): Promise<void> {
    await this.page.locator('#time-control').click();
    await this.page.locator(`li[role="option"][data-value="${value}"]`).click();
  }

  /** Opens the solo response-pace combobox on the setup screen and selects a delay in ms. */
  async selectSoloResponsePace(value: '0' | '1000' | '2000' | '5000'): Promise<void> {
    await this.page.getByTestId('solo-response-pace').click();
    await this.page.locator(`li[role="option"][data-value="${value}"]`).click();
  }
}
