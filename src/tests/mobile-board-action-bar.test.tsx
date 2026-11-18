// @vitest-environment happy-dom
/**
 * Tests the fixed mobile action bar across every game mode (D11 / W-17).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileBoardActionBar } from '../modules/board-ui/MobileBoardActionBar';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function defaultProps(
  overrides: Partial<React.ComponentProps<typeof MobileBoardActionBar>> = {},
): React.ComponentProps<typeof MobileBoardActionBar> {
  return {
    gameMode: 'analysis',
    matchStatus: 'playing',
    currentPly: 0,
    totalPlies: 0,
    isPlaying: false,
    canUndo: false,
    canOfferDraw: false,
    canClaim60MovesDraw: false,
    canResign: false,
    canFlipBoard: false,
    activeLabAidCount: 0,
    isReviewLoading: false,
    onFirst: vi.fn(),
    onPrev: vi.fn(),
    onNext: vi.fn(),
    onLast: vi.fn(),
    onTogglePlay: vi.fn(),
    onUndo: vi.fn(),
    onOfferDraw: vi.fn(),
    onClaim60MovesDraw: vi.fn(),
    onResign: vi.fn(),
    onRestart: vi.fn(),
    onReconfigure: vi.fn(),
    onStartReview: vi.fn(),
    onFlipBoard: vi.fn(),
    onOpenSheet: vi.fn(),
    ...overrides,
  };
}

describe('MobileBoardActionBar', () => {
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

  const render = (props: React.ComponentProps<typeof MobileBoardActionBar>) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <MobileBoardActionBar {...props} />
        </LanguageProvider>,
      );
    });
  };

  it('renders the action bar wrapper with an accessible label', () => {
    render(defaultProps());
    const bar = host.querySelector('[data-testid="mobile-action-bar"]');
    expect(bar).not.toBeNull();
    expect(bar?.getAttribute('aria-label')).toBeTruthy();
  });

  it('analysis mode exposes the full navigation set and the moves sheet trigger', () => {
    render(defaultProps({ gameMode: 'analysis', totalPlies: 5, currentPly: 2 }));
    for (const id of [
      'btn-first-move',
      'btn-prev-move',
      'btn-play-pause',
      'btn-next-move',
      'btn-last-move',
      'btn-mobile-sheet-moves',
    ]) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });

  it('botVsBot mode exposes play/pause, restart, prev/next and the moves sheet', () => {
    render(defaultProps({ gameMode: 'botVsBot', totalPlies: 4, currentPly: 1 }));
    for (const id of [
      'btn-play-pause',
      'btn-restart-game',
      'btn-prev-move',
      'btn-next-move',
      'btn-mobile-sheet-moves',
    ]) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });

  it('a live human-vs-bot match exposes undo, draw, resign and moves', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        totalPlies: 3,
        currentPly: 3,
        canUndo: true,
        canOfferDraw: true,
        canResign: true,
      }),
    );
    for (const id of [
      'btn-undo-move',
      'solo-draw-btn',
      'solo-resign-btn',
      'btn-mobile-sheet-moves',
    ]) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });

  it('offers the 60-move claim when eligible instead of the plain draw', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canClaim60MovesDraw: true,
      }),
    );
    expect(host.querySelector('[data-testid="solo-claim-draw-60-btn"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="solo-draw-btn"]')).toBeNull();
  });

  it('an ended match exposes replay, reconfigure, review and moves', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'ended',
        totalPlies: 10,
        currentPly: 10,
      }),
    );
    for (const id of [
      'btn-restart-game',
      'solo-start-btn',
      'btn-mobile-review',
      'btn-mobile-sheet-moves',
    ]) {
      expect(host.querySelector(`[data-testid="${id}"]`)).not.toBeNull();
    }
  });

  it('the laboratory exposes the aids trigger with an active-aid count badge', () => {
    render(
      defaultProps({
        gameMode: 'lab',
        matchStatus: 'playing',
        activeLabAidCount: 2,
      }),
    );
    const aids = host.querySelector('[data-testid="btn-mobile-sheet-aids"]');
    expect(aids).not.toBeNull();
    expect(host.querySelector('[data-testid="mobile-lab-aids-count"]')?.textContent).toBe('2');
  });

  it('opens the requested sheet tab when the moves button is tapped', () => {
    const onOpenSheet = vi.fn();
    render(defaultProps({ totalPlies: 1, onOpenSheet }));
    const moves = host.querySelector<HTMLButtonElement>('[data-testid="btn-mobile-sheet-moves"]')!;
    act(() => {
      moves.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onOpenSheet).toHaveBeenCalledWith('moves');
  });
});
