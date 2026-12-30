// @vitest-environment happy-dom
/**
 * Tests the fixed mobile action bar across every game mode (D11 / W-17).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { MobileBoardActionBar } from '../modules/board-ui/MobileBoardActionBar';
import { boardCommandsFor } from '../modules/board-ui/board-commands';
import { LanguageProvider } from '../modules/i18n';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/** Game facts the builder turns into the command list the bar renders. */
interface BarFacts {
  gameMode?: GameMode;
  matchStatus?: MatchStatus;
  currentPly?: number;
  totalPlies?: number;
  canUndo?: boolean;
  canOfferDraw?: boolean;
  canClaim60MovesDraw?: boolean;
  canResign?: boolean;
  isReviewLoading?: boolean;
  isHumanVsBotPaused?: boolean;
  canLeave?: boolean;
}

/** Builds the props of the bar, with the command list derived from game facts. */
function defaultProps(
  overrides: Partial<Omit<React.ComponentProps<typeof MobileBoardActionBar>, 'commands'>> &
    BarFacts = {},
): React.ComponentProps<typeof MobileBoardActionBar> {
  const {
    gameMode = 'analysis',
    matchStatus = 'playing',
    currentPly = 0,
    totalPlies = 0,
    canUndo = false,
    canOfferDraw = false,
    canClaim60MovesDraw = false,
    canResign = false,
    isReviewLoading = false,
    isHumanVsBotPaused = false,
    canLeave = true,
    ...props
  } = overrides;

  return {
    gameMode,
    matchStatus,
    totalPlies,
    isPlaying: false,
    commands: boardCommandsFor({
      mode: gameMode,
      matchStatus,
      currentPly,
      totalPlies,
      canUndo,
      canOfferDraw,
      canClaimDraw60: canClaim60MovesDraw,
      canResign,
      isReviewLoading,
      isHumanVsBotPaused,
      canLeave,
    }),
    isReviewLoading,
    isHumanVsBotPaused,
    activeLabAidCount: 0,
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
    onOpenSheet: vi.fn(),
    ...props,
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

  // PMB-07: six actions in order, no Coups button in the portrait bar
  // (the permanent strip covers the move list there).
  it('a live human-vs-bot match exposes the six actions in order', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        totalPlies: 3,
        currentPly: 3,
        canUndo: true,
        canOfferDraw: true,
        canResign: true,
        onPauseToggle: vi.fn(),
        onLeave: vi.fn(),
      }),
    );
    const ids = [...host.querySelectorAll('[data-testid="mobile-action-bar"] button')].map(
      (button) => button.getAttribute('data-testid'),
    );
    expect(ids).toEqual([
      'btn-undo-move',
      'btn-humanVsBot-pause',
      'btn-humanVsBot-quit',
      'solo-draw-btn',
      'solo-resign-btn',
      'btn-mobile-sheet-options',
    ]);
    expect(host.querySelector('[data-testid="btn-mobile-sheet-moves"]')).toBeNull();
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

  // PMB-07: ended humanVsBot bar is Rejouer · Revue · Réglages · Paramètres.
  it('an ended human-vs-bot match exposes replay, review, reconfigure and settings in order', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'ended',
        totalPlies: 10,
        currentPly: 10,
      }),
    );
    const ids = [...host.querySelectorAll('[data-testid="mobile-action-bar"] button')].map(
      (button) => button.getAttribute('data-testid'),
    );
    expect(ids).toEqual([
      'btn-restart-game',
      'btn-mobile-review',
      'solo-start-btn',
      'btn-mobile-sheet-options',
    ]);
    expect(host.querySelector('[data-testid="btn-mobile-sheet-moves"]')).toBeNull();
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

  it('includes the visible move count in compact aria-label and avoids conflicting aria-labels on labeled buttons (WCAG 2.5.3)', () => {
    // Compact analysis moves trigger carries totalPlies as visible text and inside aria-label.
    render(defaultProps({ gameMode: 'analysis', totalPlies: 58, currentPly: 0 }));
    const compactMoves = host.querySelector<HTMLButtonElement>(
      '[data-testid="btn-mobile-sheet-moves"]',
    )!;
    expect(compactMoves.getAttribute('aria-label')).toContain('58');

    // Without plies, compact moves trigger still has a plain aria-label without trailing count.
    render(defaultProps({ gameMode: 'analysis', totalPlies: 0, currentPly: 0, isPlaying: true }));
    expect(
      host
        .querySelector<HTMLButtonElement>('[data-testid="btn-mobile-sheet-moves"]')
        ?.getAttribute('aria-label'),
    ).toBeTruthy();

    // Every button that renders visible label text relies on that visible text for its accessible name.
    const labeledConfigs: Array<BarFacts & { isPlaying?: boolean; activeLabAidCount?: number }> = [
      { gameMode: 'humanVsBot', matchStatus: 'playing', totalPlies: 4, currentPly: 4 },
      { gameMode: 'humanVsBot', matchStatus: 'ended', totalPlies: 4, currentPly: 4 },
      {
        gameMode: 'humanVsHumanLocal',
        matchStatus: 'playing',
        canClaim60MovesDraw: true,
        canUndo: true,
        canResign: true,
      },
      { gameMode: 'humanVsHumanLocal', matchStatus: 'ended', totalPlies: 6, currentPly: 6 },
      { gameMode: 'lab', matchStatus: 'playing', activeLabAidCount: 3, totalPlies: 2 },
      { gameMode: 'lab', matchStatus: 'ended', activeLabAidCount: 0, totalPlies: 2 },
      { gameMode: 'botVsBot', matchStatus: 'playing', isPlaying: true, totalPlies: 2 },
    ];
    for (const cfg of labeledConfigs) {
      render(defaultProps(cfg));
      for (const btn of Array.from(host.querySelectorAll('button'))) {
        const text = (btn.textContent ?? '').trim();
        const ariaLabel = btn.getAttribute('aria-label');
        if (text.length > 0 && ariaLabel !== null) {
          expect(ariaLabel.toLowerCase()).toContain(text.toLowerCase());
        }
      }
    }
  });

  it('uses a compact multi-column grid in landscape rail mode', () => {
    render(defaultProps({ layout: 'rail', gameMode: 'analysis', totalPlies: 4 }));
    const analysisRow = host.querySelector('.board-action-row');
    expect(analysisRow?.className).toContain('grid-cols-3');

    render(defaultProps({ layout: 'rail', gameMode: 'humanVsBot', matchStatus: 'playing' }));
    const matchRow = host.querySelector('.board-action-row');
    expect(matchRow?.className).toContain('grid-cols-2');
  });

  it('exposes local two-player draw, 60-move claim, resign and reconfigure controls', () => {
    const onOfferDraw = vi.fn();
    const onClaim60MovesDraw = vi.fn();
    const onResign = vi.fn();
    const onReconfigure = vi.fn();
    render(
      defaultProps({
        gameMode: 'humanVsHumanLocal',
        matchStatus: 'playing',
        canOfferDraw: true,
        canResign: true,
        onOfferDraw,
        onResign,
      }),
    );
    act(() => {
      host.querySelector<HTMLButtonElement>('[data-testid="btn-local-draw"]')!.click();
      host.querySelector<HTMLButtonElement>('[data-testid="btn-local-resign"]')!.click();
    });
    expect(onOfferDraw).toHaveBeenCalledTimes(1);
    expect(onResign).toHaveBeenCalledTimes(1);

    render(
      defaultProps({
        gameMode: 'humanVsHumanLocal',
        matchStatus: 'playing',
        canClaim60MovesDraw: true,
        onClaim60MovesDraw,
      }),
    );
    act(() => {
      host
        .querySelector<HTMLButtonElement>('[data-testid="human-vs-human-local-claim-draw-60-btn"]')!
        .click();
    });
    expect(onClaim60MovesDraw).toHaveBeenCalledTimes(1);

    render(
      defaultProps({
        gameMode: 'humanVsHumanLocal',
        matchStatus: 'ended',
        totalPlies: 4,
        onReconfigure,
      }),
    );
    act(() => {
      host
        .querySelector<HTMLButtonElement>('[data-testid="human-vs-human-local-reconfigure-btn"]')!
        .click();
    });
    expect(onReconfigure).toHaveBeenCalledTimes(1);
  });

  it('handles hardware keyboard shortcuts and ignores them inside inputs or open dialogs', () => {
    const onFirst = vi.fn();
    const onPrev = vi.fn();
    const onNext = vi.fn();
    const onLast = vi.fn();
    const onTogglePlay = vi.fn();
    render(
      defaultProps({
        gameMode: 'analysis',
        currentPly: 2,
        totalPlies: 5,
        onFirst,
        onPrev,
        onNext,
        onLast,
        onTogglePlay,
      }),
    );

    const fire = (key: string, target: EventTarget = window) => {
      act(() => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      });
    };

    fire('ArrowLeft');
    fire('ArrowRight');
    fire('ArrowUp');
    fire('ArrowDown');
    fire(' ');
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onFirst).toHaveBeenCalledTimes(1);
    expect(onLast).toHaveBeenCalledTimes(1);
    expect(onTogglePlay).toHaveBeenCalledTimes(1);

    // Ignored when focus is inside an input or when a modal dialog is open.
    const input = document.createElement('input');
    document.body.appendChild(input);
    fire('ArrowLeft', input);
    input.remove();

    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    fire('ArrowRight');
    dialog.remove();

    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  // PMB-06: the humanVsBot pause toggle sits right after undo in a live
  // human-vs-bot match; while paused it reads "resume" and stays pressed.
  it('exposes the humanVsBot pause toggle in a live human-vs-bot match', () => {
    const onPauseToggle = vi.fn();
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canUndo: true,
        onPauseToggle,
      }),
    );
    const pause = host.querySelector('[data-testid="btn-humanVsBot-pause"]');
    expect(pause).not.toBeNull();
    expect(pause?.getAttribute('aria-pressed')).toBe('false');
    expect(pause?.textContent).toContain('Pause');

    act(() => {
      pause?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onPauseToggle).toHaveBeenCalledTimes(1);
  });

  // User correction (2026-12-30): while paused the bar sits inert under the
  // veil — the pause button keeps its Pause icon and label, no play switch.
  it('keeps the Pause icon and label while the humanVsBot match is paused', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canUndo: true,
        isHumanVsBotPaused: false,
        onPauseToggle: vi.fn(),
      }),
    );
    const playingIcon = host.querySelector('[data-testid="btn-humanVsBot-pause"] svg')?.outerHTML;

    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canUndo: true,
        isHumanVsBotPaused: true,
        onPauseToggle: vi.fn(),
      }),
    );
    const pause = host.querySelector('[data-testid="btn-humanVsBot-pause"]');
    expect(pause?.getAttribute('aria-pressed')).toBe('true');
    expect(pause?.textContent).toContain('Pause');
    expect(pause?.textContent).not.toContain('Reprendre');
    expect(pause?.querySelector('svg')?.outerHTML).toBe(playingIcon);
  });

  it('keeps hardware keyboard shortcuts inert while the humanVsBot match is paused', () => {
    const onPrev = vi.fn();
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        currentPly: 2,
        totalPlies: 4,
        isHumanVsBotPaused: true,
        onPauseToggle: vi.fn(),
        onPrev,
      }),
    );
    act(() => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
      );
    });
    expect(onPrev).not.toHaveBeenCalled();
  });

  // PMB-07: the landscape rail keeps Coups full-width under the six actions.
  it('the landscape rail exposes six humanVsBot actions plus a full-width moves button', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        totalPlies: 3,
        currentPly: 3,
        canUndo: true,
        canOfferDraw: true,
        canResign: true,
        layout: 'rail',
        onPauseToggle: vi.fn(),
        onLeave: vi.fn(),
      }),
    );
    const ids = [...host.querySelectorAll('[data-testid="mobile-action-bar"] button')].map(
      (button) => button.getAttribute('data-testid'),
    );
    expect(ids).toEqual([
      'btn-undo-move',
      'btn-humanVsBot-pause',
      'btn-humanVsBot-quit',
      'solo-draw-btn',
      'solo-resign-btn',
      'btn-mobile-sheet-options',
      'btn-mobile-sheet-moves',
    ]);
    expect(host.querySelector('[data-testid="btn-mobile-sheet-moves"]')?.className).toContain(
      'col-span-2',
    );
  });

  // PMB-07: Quitter stays visible but disabled with its reason in custom difficulty.
  it('disables Quitter with its accessible reason when leaving cannot save', () => {
    const reason = 'Sauvegarde indisponible en difficulté sur-mesure';
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canLeave: false,
        leaveDisabledReason: reason,
        onPauseToggle: vi.fn(),
        onLeave: vi.fn(),
      }),
    );
    const quit = host.querySelector<HTMLButtonElement>('[data-testid="btn-humanVsBot-quit"]');
    expect(quit).not.toBeNull();
    expect(quit?.disabled).toBe(true);
    expect(quit?.getAttribute('aria-label')).toContain(reason);
  });

  it('calls the leave handler on Quitter click', () => {
    const onLeave = vi.fn();
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        onPauseToggle: vi.fn(),
        onLeave,
      }),
    );
    const quit = host.querySelector('[data-testid="btn-humanVsBot-quit"]');
    act(() => {
      quit?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  // PMB-07: Paramètres moved from the header into every mobile bar.
  it('exposes the settings button in every mobile mode bar', () => {
    for (const gameMode of ['analysis', 'botVsBot', 'lab', 'humanVsHumanLocal'] as const) {
      render(defaultProps({ gameMode, matchStatus: 'playing', totalPlies: 2, currentPly: 2 }));
      expect(
        host.querySelector('[data-testid="btn-mobile-sheet-options"]'),
        gameMode,
      ).not.toBeNull();
    }
  });

  it('opens the options sheet from the bar settings button', () => {
    const onOpenSheet = vi.fn();
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        onPauseToggle: vi.fn(),
        onLeave: vi.fn(),
        onOpenSheet,
      }),
    );
    act(() => {
      host
        .querySelector('[data-testid="btn-mobile-sheet-options"]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(onOpenSheet).toHaveBeenCalledWith('options');
  });

  // PMB-07: under 400 px the humanVsBot labels hide (icon-only) but names stay accessible.
  it('hides humanVsBot labels under 400px while keeping accessible names', () => {
    render(
      defaultProps({
        gameMode: 'humanVsBot',
        matchStatus: 'playing',
        canUndo: true,
        canResign: true,
        onPauseToggle: vi.fn(),
        onLeave: vi.fn(),
      }),
    );
    for (const id of ['btn-humanVsBot-quit', 'btn-mobile-sheet-options', 'solo-resign-btn']) {
      const button = host.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
      expect(button?.getAttribute('aria-label'), id).toBeTruthy();
      const label = button?.querySelector('span');
      expect(label?.className, id).toContain('max-[399px]:hidden');
    }
  });

  it('exposes no humanVsBot pause toggle outside human-vs-bot', () => {
    render(
      defaultProps({
        gameMode: 'humanVsHumanLocal',
        matchStatus: 'playing',
        canUndo: true,
        onPauseToggle: vi.fn(),
      }),
    );
    expect(host.querySelector('[data-testid="btn-humanVsBot-pause"]')).toBeNull();
  });
});
