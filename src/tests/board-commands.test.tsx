// @vitest-environment happy-dom
/**
 * Tests the shared board-command rules and that the three board surfaces agree.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { BoardToolbar } from '../modules/board-ui/BoardToolbar';
import { PlaybackControls } from '../modules/board-ui/PlaybackControls';
import { MobileBoardActionBar } from '../modules/board-ui/MobileBoardActionBar';
import {
  boardCommandsFor,
  canAutoplayInMode,
  canFlipBoardInMode,
  hasBoardCommand,
  isBoardCommandEnabled,
  isSpectatorBoardMode,
  type BoardCommandState,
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

/** Game facts used by every surface in these tests. */
function commandState(
  mode: GameMode,
  overrides: Partial<BoardCommandState> = {},
): BoardCommandState {
  return {
    mode,
    matchStatus: 'playing',
    currentPly: 2,
    totalPlies: 4,
    canUndo: false,
    canOfferDraw: false,
    canClaimDraw60: false,
    canResign: false,
    isReviewLoading: false,
    isHumanVsBotPaused: false,
    canLeave: true,
    ...overrides,
  };
}

function mobileBarProps(mode: GameMode, overrides: Partial<BoardCommandState> = {}) {
  return {
    gameMode: mode,
    matchStatus: 'playing' as const,
    currentPly: 2,
    totalPlies: 4,
    isPlaying: false,
    commands: boardCommandsFor(commandState(mode, overrides)),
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
    onOpenSheet: vi.fn(),
  };
}

describe('boardCommandsFor', () => {
  const ids = (mode: GameMode, overrides: Partial<BoardCommandState> = {}) =>
    boardCommandsFor(commandState(mode, overrides)).map((command) => command.id);

  it('offers history browsing in every mode', () => {
    for (const mode of MODES) {
      for (const id of ['first', 'prev', 'next', 'last'] as const) {
        expect(ids(mode)).toContain(id);
      }
    }
  });

  it('offers a replay where nobody plays a colour, or once the match has ended', () => {
    expect(ids('analysis')).toContain('playPause');
    expect(ids('botVsBot')).toContain('playPause');
    expect(ids('humanVsBot')).not.toContain('playPause');
    expect(ids('humanVsHumanLocal')).not.toContain('playPause');
    expect(ids('humanVsBot', { matchStatus: 'ended' })).toContain('playPause');
  });

  it('offers match commands only while a human match runs', () => {
    for (const id of ['undo', 'draw', 'claimDraw', 'resign'] as const) {
      expect(ids('humanVsBot')).toContain(id);
      expect(ids('humanVsHumanLocal')).toContain(id);
      expect(ids('lab')).toContain(id);
      expect(ids('analysis')).not.toContain(id);
      expect(ids('botVsBot')).not.toContain(id);
      expect(ids('humanVsBot', { matchStatus: 'ended' })).not.toContain(id);
    }
  });

  it('offers session commands where they make sense', () => {
    expect(ids('botVsBot')).toContain('restart');
    expect(ids('humanVsBot')).not.toContain('restart');
    expect(ids('humanVsBot', { matchStatus: 'ended' })).toEqual(
      expect.arrayContaining(['restart', 'reconfigure', 'review']),
    );
    expect(ids('lab', { matchStatus: 'ended' })).not.toContain('review');
    expect(ids('lab')).toContain('aids');
    expect(ids('analysis')).not.toContain('aids');
  });

  it('carries the facts of the game into the enabled flags', () => {
    const atStart = boardCommandsFor(commandState('analysis', { currentPly: 0, totalPlies: 4 }));
    expect(hasBoardCommand(atStart, 'prev')).toBe(true);
    expect(isBoardCommandEnabled(atStart, 'prev')).toBe(false);
    expect(isBoardCommandEnabled(atStart, 'next')).toBe(true);

    const idleMatch = boardCommandsFor(
      commandState('humanVsBot', { canUndo: false, canResign: false }),
    );
    expect(hasBoardCommand(idleMatch, 'undo')).toBe(true);
    expect(isBoardCommandEnabled(idleMatch, 'undo')).toBe(false);
    expect(isBoardCommandEnabled(idleMatch, 'resign')).toBe(false);

    const readyMatch = boardCommandsFor(
      commandState('humanVsBot', { canUndo: true, canResign: true, canClaimDraw60: true }),
    );
    expect(isBoardCommandEnabled(readyMatch, 'undo')).toBe(true);
    expect(isBoardCommandEnabled(readyMatch, 'resign')).toBe(true);
    expect(isBoardCommandEnabled(readyMatch, 'claimDraw')).toBe(true);
  });

  it('offers the humanVsBot pause toggle only in a live human-vs-bot match (PMB-06)', () => {
    expect(ids('humanVsBot')).toContain('pause');
    expect(
      isBoardCommandEnabled(
        boardCommandsFor(commandState('humanVsBot', { isHumanVsBotPaused: true })),
        'pause',
      ),
    ).toBe(true);
    for (const mode of ['humanVsHumanLocal', 'lab', 'analysis', 'botVsBot'] as const) {
      expect(ids(mode)).not.toContain('pause');
    }
    expect(ids('humanVsBot', { matchStatus: 'ended' })).not.toContain('pause');
  });

  it('offers leave only in a live human-vs-bot match, disabled without a savable persona (PMB-07)', () => {
    expect(ids('humanVsBot')).toContain('leave');
    expect(isBoardCommandEnabled(boardCommandsFor(commandState('humanVsBot')), 'leave')).toBe(true);
    expect(
      isBoardCommandEnabled(
        boardCommandsFor(commandState('humanVsBot', { canLeave: false })),
        'leave',
      ),
    ).toBe(false);
    for (const mode of ['humanVsHumanLocal', 'lab', 'analysis', 'botVsBot'] as const) {
      expect(ids(mode)).not.toContain('leave');
    }
    expect(ids('humanVsBot', { matchStatus: 'ended' })).not.toContain('leave');
  });

  it('hides the review command while a review is loading, or without moves', () => {
    expect(
      isBoardCommandEnabled(
        boardCommandsFor(
          commandState('humanVsBot', { matchStatus: 'ended', isReviewLoading: true }),
        ),
        'review',
      ),
    ).toBe(false);
    expect(
      isBoardCommandEnabled(
        boardCommandsFor(commandState('humanVsBot', { matchStatus: 'ended', totalPlies: 0 })),
        'review',
      ),
    ).toBe(false);
  });
});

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

  it('shows the desktop strip exactly the replay the model offers', () => {
    for (const mode of MODES) {
      for (const matchStatus of ['playing', 'ended'] as const) {
        const state = commandState(mode, { matchStatus });
        const commands = boardCommandsFor(state);
        render(
          <PlaybackControls
            currentPly={2}
            totalPlies={4}
            isPlaying={false}
            gameMode={mode}
            commands={commands}
            onFirst={vi.fn()}
            onPrev={vi.fn()}
            onTogglePlay={vi.fn()}
            onNext={vi.fn()}
            onLast={vi.fn()}
          />,
        );
        const play = host.querySelector('[data-testid="btn-play-pause"]');

        expect({ mode, matchStatus, offered: play !== null }).toEqual({
          mode,
          matchStatus,
          offered: hasBoardCommand(commands, 'playPause'),
        });
      }
    }
  });

  it('gives the desktop toolbar the undo, restart and flip the model offers', () => {
    for (const mode of MODES) {
      for (const matchStatus of ['playing', 'ended'] as const) {
        const commands = boardCommandsFor(commandState(mode, { matchStatus, canUndo: true }));
        render(
          <BoardToolbar
            isFlipped={false}
            onFlip={vi.fn()}
            onUndo={vi.fn()}
            onRestart={vi.fn()}
            gameMode={mode}
            commands={commands}
          />,
        );
        const offered = (testId: string) =>
          host.querySelector(`[data-testid="${testId}"]`) !== null;

        expect({
          mode,
          matchStatus,
          undo: offered('btn-undo-move'),
          restart: offered('btn-restart-game'),
          flip: offered('btn-flip-board'),
        }).toEqual({
          mode,
          matchStatus,
          undo: hasBoardCommand(commands, 'undo'),
          restart: hasBoardCommand(commands, 'restart'),
          flip: hasBoardCommand(commands, 'flip'),
        });
      }
    }
  });

  it('leaves the F key to the browser on either surface, even where flipping is allowed', () => {
    const flip = vi.fn();
    const surfaces = [
      <BoardToolbar key="desktop" isFlipped={false} onFlip={flip} gameMode="botVsBot" />,
      <MobileBoardActionBar key="mobile" {...mobileBarProps('botVsBot')} />,
    ];

    for (const surface of surfaces) {
      render(surface);
      for (const key of ['f', 'F']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        act(() => {
          window.dispatchEvent(event);
        });
        expect(event.defaultPrevented).toBe(false);
      }
    }
    expect(flip).not.toHaveBeenCalled();
  });
});
