// @vitest-environment happy-dom
/**
 * Tests the shared board-command rules and that the three board surfaces agree.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardToolbar, PlaybackControls } from '../modules/board-ui/GameControls';
import { MobileBoardActionBar } from '../modules/board-ui/MobileBoardActionBar';
import {
  canAutoplayInMode,
  canFlipBoardInMode,
  isSpectatorBoardMode,
} from '../modules/board-ui/board-commands';
import { LanguageProvider } from '../modules/i18n';
import { BoardPieceThemeProvider } from '../modules/board-ui/board-theme-context';
import type { GameMode } from '@xiangqi-forge/core/game-mode';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const MODES: readonly GameMode[] = [
  'analysis',
  'humanVsBot',
  'humanVsHumanLocal',
  'botVsBot',
  'lab',
];

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(node: React.ReactNode): void {
  act(() =>
    root.render(
      <LanguageProvider>
        <BoardPieceThemeProvider>{node}</BoardPieceThemeProvider>
      </LanguageProvider>,
    ),
  );
}

/** Dispatches a key the way the browser does: on the focused element's window. */
function press(key: string, target: EventTarget = window): void {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

function mobileBarProps(mode: GameMode) {
  return {
    gameMode: mode,
    matchStatus: 'playing' as const,
    currentPly: 2,
    totalPlies: 4,
    isPlaying: false,
    canUndo: false,
    canOfferDraw: false,
    canClaim60MovesDraw: false,
    canResign: false,
    canFlipBoard: canFlipBoardInMode(mode),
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
  };
}

describe('board command rules', () => {
  it('lets nobody drive a replay where a human plays a colour', () => {
    expect(MODES.filter((mode) => canAutoplayInMode(mode))).toEqual(['analysis', 'botVsBot']);
    expect(MODES.filter((mode) => canFlipBoardInMode(mode))).toEqual(['analysis', 'botVsBot']);
    expect(MODES.filter((mode) => isSpectatorBoardMode(mode))).toEqual(['analysis', 'botVsBot']);
  });
});

describe('board surfaces agree with the shared rules', () => {
  it('offers the flip button on the desktop toolbar only where flipping is allowed', () => {
    for (const mode of MODES) {
      render(<BoardToolbar isFlipped={false} onFlip={vi.fn()} gameMode={mode} />);
      const flip = host.querySelector('[data-testid="btn-flip-board"]');

      expect({ mode, offered: flip !== null }).toEqual({
        mode,
        offered: canFlipBoardInMode(mode),
      });
    }
  });

  it('lets Space start a replay on the desktop strip only where autoplay is allowed', () => {
    for (const mode of MODES) {
      const onTogglePlay = vi.fn();
      render(
        <PlaybackControls
          currentPly={2}
          totalPlies={4}
          isPlaying={false}
          gameMode={mode}
          onFirst={vi.fn()}
          onPrev={vi.fn()}
          onTogglePlay={onTogglePlay}
          onNext={vi.fn()}
          onLast={vi.fn()}
        />,
      );
      press(' ');

      expect({ mode, played: onTogglePlay.mock.calls.length }).toEqual({
        mode,
        played: canAutoplayInMode(mode) ? 1 : 0,
      });
    }
  });

  it('lets Space start a replay on the mobile bar under exactly the same rule', () => {
    for (const mode of MODES) {
      const props = mobileBarProps(mode);
      render(<MobileBoardActionBar {...props} />);
      press(' ');

      expect({ mode, played: props.onTogglePlay.mock.calls.length }).toEqual({
        mode,
        played: canAutoplayInMode(mode) ? 1 : 0,
      });
    }
  });

  it('flips the board on F from either surface, and never while typing', () => {
    const flip = vi.fn();
    render(<BoardToolbar isFlipped={false} onFlip={flip} gameMode="botVsBot" />);

    press('f');
    expect(flip).toHaveBeenCalledTimes(1);

    const field = document.createElement('input');
    document.body.append(field);
    press('f', field);
    field.remove();
    expect(flip).toHaveBeenCalledTimes(1);
  });
});
