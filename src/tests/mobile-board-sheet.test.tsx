// @vitest-environment happy-dom
/**
 * Tests the mobile bottom-sheet drawer for secondary board panels (D11 / W-17).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { MobileBoardSheet } from '../modules/app-shell/MobileBoardSheet';
import type { MobileBoardSheetProps } from '../modules/app-shell/MobileBoardSheet';
import { BoardPieceThemeProvider } from '../modules/board-ui/board-theme-context';
import { ThemeProvider } from '../modules/theme';
import { LanguageProvider } from '../modules/i18n';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { DEFAULT_ENGINE_SETTINGS } from '@xiangqi-forge/core/engine';
import { SAMPLE_GAMES } from '../modules/game-database';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const parsedGame = parsePgn(SAMPLE_GAMES[0]!.pgn);

function Harness({ children }: { children: React.ReactNode }) {
  // The sheet reads coordinates/theme from the board-piece-theme context.
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BoardPieceThemeProvider>{children}</BoardPieceThemeProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

describe('MobileBoardSheet', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
  });

  const baseProps = () => ({
    isOpen: true,
    activeTab: 'moves' as const,
    onSelectTab: vi.fn(),
    onClose: vi.fn(),
    gameMode: 'analysis' as const,
    matchStatus: 'playing' as const,
    styleMode: 'traditional' as const,
    aids: {
      engineBanner: true,
      evaluationBar: false,
      evaluationGraph: true,
      bestMoveArrow: false,
    },
    labAids: {
      engineBanner: true,
      evaluationBar: true,
      evaluationGraph: true,
      bestMoveArrow: false,
    },
    onLabAidChange: vi.fn(),
    onOpenAnalysisSettings: vi.fn(),
    onReconfigure: vi.fn(),
    canOfferDraw: false,
    canClaim60MovesDraw: false,
    onOfferDraw: vi.fn(),
    parsedPgn: parsedGame,
    mainLine: parsedGame.mainLine,
    currentPly: 0,
    totalPlies: parsedGame.mainLine.length,
    onSelectPly: vi.fn(),
    onAnnotateMove: vi.fn(),
    playbackSpeed: 1200,
    onSpeedChange: vi.fn(),
    engineSettings: DEFAULT_ENGINE_SETTINGS,
    evalHistory: [],
    gameReviewData: null,
    isGameReviewBannerVisible: false,
    isReviewLoading: false,
    redName: 'Red',
    blackName: 'Black',
    onStartReview: vi.fn(),
    onOpenReviewSummary: vi.fn(),
    onDismissReviewBanner: vi.fn(),
    onDownloadPgn: vi.fn(),
    onOpenDatabase: vi.fn(),
    onOpenImport: vi.fn(),
    canFlipBoard: true,
    isFlipped: false,
    onFlipBoard: vi.fn(),
  });

  const render = (props: MobileBoardSheetProps) => {
    act(() => {
      root.render(
        <Harness>
          <MobileBoardSheet {...props} />
        </Harness>,
      );
    });
  };

  it('renders the sheet, its tabs and the move list when open', () => {
    render(baseProps());
    expect(host.querySelector('[data-testid="mobile-board-sheet"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="mobile-sheet-tab-moves"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="mobile-sheet-tab-analysis"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="move-history-table"]')).not.toBeNull();
  });

  it('makes the move history inert while a humanVsBot match is paused', () => {
    render({ ...baseProps(), gameMode: 'humanVsBot', isHumanVsBotPaused: true });
    const table = host.querySelector('[data-testid="move-history-table"]');
    expect(table).not.toBeNull();
    expect(table?.closest('[inert]')).not.toBeNull();
  });

  it('locks the review action while a humanVsBot match is paused', () => {
    render({ ...baseProps(), gameMode: 'humanVsBot', isHumanVsBotPaused: true });
    const review = host.querySelector<HTMLButtonElement>(
      '[data-testid="btn-start-game-review-table"]',
    );
    expect(review).not.toBeNull();
    expect(review?.disabled).toBe(true);
  });

  it('keeps the review action enabled while not paused', () => {
    render({ ...baseProps(), gameMode: 'humanVsBot', isHumanVsBotPaused: false });
    const review = host.querySelector<HTMLButtonElement>(
      '[data-testid="btn-start-game-review-table"]',
    );
    expect(review?.disabled).toBe(false);
  });

  it('renders nothing when closed', () => {
    render({ ...baseProps(), isOpen: false });
    expect(host.querySelector('[data-testid="mobile-board-sheet"]')).toBeNull();
  });

  it('switches to the analysis tab and offers the analysis tab when the graph is enabled', () => {
    const onSelectTab = vi.fn();
    render({ ...baseProps(), onSelectTab });
    const analysisTab = host.querySelector<HTMLButtonElement>(
      '[data-testid="mobile-sheet-tab-analysis"]',
    )!;
    act(() => {
      analysisTab.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onSelectTab).toHaveBeenCalledWith('analysis');
  });

  it('keeps sound and flip in the sheet and delegates global settings', () => {
    const onFlipBoard = vi.fn();
    const onClose = vi.fn();
    const onOpenAnalysisSettings = vi.fn();
    render({ ...baseProps(), activeTab: 'options', onFlipBoard, onClose, onOpenAnalysisSettings });
    for (const id of ['mobile-open-general-settings', 'btn-toggle-sound', 'btn-sheet-flip-board']) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }

    act(() => {
      host.querySelector<HTMLButtonElement>('[data-testid="btn-toggle-sound"]')!.click();
      host.querySelector<HTMLButtonElement>('[data-testid="btn-sheet-flip-board"]')!.click();
      host
        .querySelector<HTMLButtonElement>('[data-testid="mobile-open-general-settings"]')!
        .click();
    });
    expect(host.querySelector('[data-testid="btn-toggle-coordinates"]')).toBeNull();
    expect(onOpenAnalysisSettings).toHaveBeenCalledTimes(1);
    expect(onFlipBoard).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('wires analysis moves-tab utilities and aligns playback speed with desktop presets', () => {
    const onStartReview = vi.fn();
    const onDownloadPgn = vi.fn();
    const onOpenDatabase = vi.fn();
    const onOpenImport = vi.fn();
    const onSpeedChange = vi.fn();
    const onClose = vi.fn();
    render({
      ...baseProps(),
      onStartReview,
      onDownloadPgn,
      onOpenDatabase,
      onOpenImport,
      onSpeedChange,
      onClose,
    });

    const speedSelect = host.querySelector<HTMLSelectElement>(
      '[data-testid="select-playback-speed"]',
    )!;
    expect(speedSelect.value).toBe('1200');
    act(() => {
      speedSelect.value = '600';
      speedSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onSpeedChange).toHaveBeenCalledWith(600);

    act(() => {
      host.querySelector<HTMLButtonElement>('[data-testid="btn-sheet-download-pgn"]')!.click();
      host.querySelector<HTMLButtonElement>('[data-testid="btn-start-game-review-table"]')!.click();
      host.querySelector<HTMLButtonElement>('[data-testid="btn-sheet-open-database"]')!.click();
      host.querySelector<HTMLButtonElement>('[data-testid="btn-sheet-open-import"]')!.click();
    });
    expect(onDownloadPgn).toHaveBeenCalledTimes(1);
    expect(onStartReview).toHaveBeenCalledTimes(1);
    expect(onOpenDatabase).toHaveBeenCalledTimes(1);
    expect(onOpenImport).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('renders analysis, laboratory aids, live reconfigure/draw fallback, and falls back when analysis is hidden', () => {
    const onOpenAnalysisSettings = vi.fn();
    const onReconfigure = vi.fn();
    const onOfferDraw = vi.fn();

    // Analysis tab mounts the graph without the desktop engine banner.
    render({ ...baseProps(), activeTab: 'analysis', onOpenAnalysisSettings });
    expect(host.querySelector('[data-testid="sheet-engine-status-bar"]')).toBeNull();
    expect(host.querySelector('[data-testid="engine-status-bar"]')).toBeNull();
    expect(host.querySelector('[data-testid="evaluation-graph"]')).not.toBeNull();

    // Lab aids tab mounts aid switches without a live opponent editor.
    render({
      ...baseProps(),
      gameMode: 'lab',
      activeTab: 'aids',
      onOpenAnalysisSettings,
    });
    expect(host.querySelector('[data-testid="lab-analysis"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="btn-sheet-custom-opponent"]')).toBeNull();

    // Live humanVsBot match with activeTab='analysis' and all aids off falls back to 'moves'
    // and exposes the mutual-draw fallback when 60-move claim replaces bar draw.
    render({
      ...baseProps(),
      gameMode: 'humanVsBot',
      matchStatus: 'playing',
      activeTab: 'analysis',
      aids: {
        engineBanner: false,
        evaluationBar: false,
        evaluationGraph: false,
        bestMoveArrow: false,
      },
      canClaim60MovesDraw: true,
      canOfferDraw: true,
      canFlipBoard: false,
      onReconfigure,
      onOfferDraw,
    });
    expect(host.querySelector('[data-testid="mobile-sheet-tab-analysis"]')).toBeNull();
    expect(host.querySelector('[data-testid="solo-start-btn"]')).toBeNull();
    act(() => host.querySelector<HTMLButtonElement>('[data-testid="solo-draw-btn"]')!.click());
    render({
      ...baseProps(),
      gameMode: 'humanVsBot',
      matchStatus: 'playing',
      activeTab: 'options',
      onReconfigure,
    });
    act(() => host.querySelector<HTMLButtonElement>('[data-testid="solo-start-btn"]')!.click());
    expect(onReconfigure).toHaveBeenCalledTimes(1);
    expect(onOfferDraw).toHaveBeenCalledTimes(1);
  });
});
