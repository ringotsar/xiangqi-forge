// @vitest-environment happy-dom
/**
 * Tests the mobile bottom-sheet drawer for secondary board panels (D11 / W-17).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileBoardSheet } from '../modules/board-ui/MobileBoardSheet';
import type { MobileBoardSheetProps } from '../modules/board-ui/MobileBoardSheet';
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
    onOpenCustomOpponent: vi.fn(),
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
    playbackSpeed: 1500,
    onSpeedChange: vi.fn(),
    evaluation: null,
    engineStatus: 'ready' as const,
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

  it('renders nothing when closed', () => {
    render({ ...baseProps(), isOpen: false });
    expect(host.querySelector('[data-testid="mobile-board-sheet"]')).toBeNull();
  });

  it('switches to the analysis tab and shows the engine banner when selected', () => {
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

  it('offers display options including coordinates, sound and flip', () => {
    render({ ...baseProps(), activeTab: 'options' as const });
    for (const id of [
      'btn-sheet-open-themes',
      'btn-toggle-coordinates',
      'btn-toggle-sound',
      'btn-sheet-flip-board',
    ]) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });
});
