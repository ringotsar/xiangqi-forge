// @vitest-environment happy-dom
/**
 * Tests clock lifecycle integration with match modes, moves, pause, and timeout handling.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  useGameModeController,
  type GameModeController,
} from '../modules/game-mode/useGameModeController';
import {
  useXiangqiGameSession,
  type XiangqiGameSession,
} from '../modules/xiangqi-core/useXiangqiGameSession';
import { usePgnExport } from '../modules/pgn-export';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { engineService } from '../modules/engine/engine-service';
import { DEFAULT_ENGINE_SETTINGS } from '@xiangqi-forge/core/engine';
import { audioService } from '../modules/audio';
import { createSimulationSetup, movesToUciMovetext } from '@xiangqi-forge/core/game-mode';
import { TIME_CONTROLS, type TimeControl } from '@xiangqi-forge/core/time-control';
import {
  BOT_DIFFICULTY_PRESETS,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  GAME_OVER_MODAL_DELAY_MS,
} from '@xiangqi-forge/core/solo-game';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let controller: GameModeController;
let session: XiangqiGameSession;
let pgnText: string;
let root: Root;
let host: HTMLDivElement;

function Harness() {
  session = useXiangqiGameSession({ initialPgnString: '' });
  controller = useGameModeController({ ...session });
  pgnText = usePgnExport({
    parsedPgn: session.parsedPgn,
    gameMode: controller.gameMode,
    gameResult: controller.gameResult,
  }).currentPgnText;
  return <div />;
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}
function choose(control: TimeControl) {
  act(() => controller.setTimeControl(control));
}
function playRed() {
  act(() => controller.handleSquareClick({ col: 1, row: 2 }));
  act(() => controller.handleSquareClick({ col: 4, row: 2 }));
}
function playBlack() {
  act(() => controller.handleSquareClick({ col: 1, row: 7 }));
  act(() => controller.handleSquareClick({ col: 4, row: 7 }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-09T12:00:00Z'));
  vi.spyOn(opponentEngine, 'requestMove').mockImplementation(() => new Promise(() => {}));
  vi.spyOn(opponentEngine, 'cancel').mockImplementation(() => {});
  vi.spyOn(audioService, 'play').mockImplementation(() => {});
  vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Harness />));
  // Legacy clock-integration assertions verify each persona's own minMoveDelayMs (override 1s UI default).
  act(() => controller.setSoloResponsePaceMs(null));
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Game clock lifecycle', () => {
  it('keeps analysis untimed, starts Red immediately in local human-vs-human, then credits increments', async () => {
    await advance(900000);
    expect(controller.gameResult).toBeNull();
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    expect(controller.clock.activeColor).toBe('red');
    await advance(2500);
    expect(controller.clock.remainingMs).toEqual({ red: 57500, black: 60000 });
    playRed();
    expect(controller.clock.remainingMs).toEqual({ red: 58500, black: 60000 });
    expect(controller.clock.activeColor).toBe('black');
    await advance(1500);
    playBlack();
    expect(controller.clock.remainingMs).toEqual({ red: 58500, black: 59500 });
    expect(session.totalPlies).toBe(2);
  });

  it('declares the correct local human-vs-human winner, freezes clocks and exports timeout and cadence', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(1000);
    expect(controller.gameResult).toMatchObject({
      reason: 'timeout',
      winner: 'black',
      resultScore: '0-1',
      totalPlies: 0,
    });
    expect(controller.isGameOverModalOpen).toBe(true);
    expect(controller.clock.activeColor).toBeNull();
    expect(controller.clock.remainingMs).toEqual({ red: 0, black: 1000 });
    expect(pgnText).toContain('[TimeControl "1+0"]');
    expect(pgnText).toContain('[Result "0-1"]');
    expect(pgnText).toContain('[Termination "timeout"]');
    playRed();
    act(() => controller.handleUndo());
    await advance(3000);
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.remainingMs.black).toBe(1000);
  });

  it('declares Red winner when Black flags after a move', async () => {
    choose({ id: 'custom', initialSeconds: 2, incrementSeconds: 1 });
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(500);
    playRed();
    await advance(2000);
    expect(controller.gameResult).toMatchObject({
      winner: 'red',
      resultScore: '1-0',
      totalPlies: 1,
    });
    expect(controller.clock.remainingMs.red).toBe(2500);
  });

  it('rejects a move at the deadline even before the periodic timer has run', () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 100 });
    act(() => controller.startHumanVsHumanLocalGame());
    vi.setSystemTime(Date.now() + 1000);
    playRed();
    expect(session.totalPlies).toBe(0);
    expect(controller.gameResult?.reason).toBe('timeout');
    expect(controller.clock.remainingMs.red).toBe(0);
  });

  it('charges background time on visibility change', () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    vi.setSystemTime(Date.now() + 61000);
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(controller.gameResult?.winner).toBe('black');
  });

  it('does not change an active clock when selecting the next cadence', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(1000);
    choose(TIME_CONTROLS[4]!);
    expect(controller.clock.control.id).toBe('bullet');
    expect(controller.clock.remainingMs.red).toBe(59000);
    expect(pgnText).toContain('[TimeControl "60+1"]');
    act(() => controller.handleRestart());
    expect(controller.clock.control.id).toBe('tournament');
    expect(controller.clock.remainingMs).toEqual({ red: 2700000, black: 2700000 });
  });

  it('restores both clocks and the correct turn on undo', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(2000);
    playRed();
    await advance(1000);
    playBlack();
    act(() => controller.handleUndo());
    expect(session.totalPlies).toBe(1);
    expect(controller.clock).toMatchObject({
      activeColor: 'black',
      remainingMs: { red: 59000, black: 60000 },
    });
  });

  it('keeps analysis undo and restart as navigation, without changing the recorded game or clock', () => {
    act(() => controller.startHumanVsHumanLocalGame());
    playRed();
    playBlack();
    expect(session.totalPlies).toBe(2);
    act(() => controller.selectMode('analysis', true));
    expect(controller.clock.activeColor).toBeNull();

    act(() => controller.handleUndo());
    expect(session.currentPly).toBe(1);
    expect(session.totalPlies).toBe(2);
    act(() => controller.handleRestart());
    expect(session.currentPly).toBe(0);
    expect(session.totalPlies).toBe(2);
    expect(controller.gameMode).toBe('analysis');
    expect(controller.clock.activeColor).toBeNull();
  });

  it('refreshes the local two-player lobby without starting the clock', () => {
    act(() => controller.selectMode('humanVsHumanLocal'));
    choose(TIME_CONTROLS[0]!);
    act(() => controller.handleRestart());

    expect(controller.matchStatus).toBe('setup');
    expect(controller.clock.activeColor).toBeNull();
    expect(session.totalPlies).toBe(0);
    expect(pgnText).toContain('[TimeControl "60+1"]');
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
  });

  it('stops clocks on analysis/import reset and prevents a later timeout', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(300);
    act(() => controller.resetModeState());
    expect(controller.gameMode).toBe('analysis');
    expect(controller.clock.activeColor).toBeNull();
    await advance(2000);
    expect(controller.gameResult).toBeNull();
    expect(controller.clock.remainingMs.red).toBe(700);
  });

  it('stops both clocks on resignation', async () => {
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(300);
    act(() => controller.handleResign());
    const stopped = controller.clock.remainingMs;
    await advance(900000);
    expect(controller.gameResult?.reason).toBe('resignation');
    expect(controller.clock.remainingMs).toEqual(stopped);
  });

  it('keeps the first result when a draw is offered in the same tick as resignation', () => {
    act(() => controller.startHumanVsHumanLocalGame());
    act(() => {
      controller.handleResign();
      controller.handleOfferDraw();
      controller.handleClaim60MovesDraw();
    });
    expect(controller.gameResult).toMatchObject({ reason: 'resignation', resultScore: '0-1' });
    expect(controller.drawOfferNotification).toBeNull();
    expect(controller.clock.activeColor).toBeNull();
    expect(pgnText).toContain('[Termination "resignation"]');
  });

  it('dismisses a too-early draw offer while the match clock keeps running', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    act(() => controller.handleOfferDraw());
    expect(controller.drawOfferNotification).not.toBeNull();
    expect(controller.gameResult).toBeNull();
    await advance(3999);
    expect(controller.drawOfferNotification).not.toBeNull();
    expect(controller.clock.activeColor).toBe('red');
    await advance(1);
    expect(controller.drawOfferNotification).toBeNull();
    expect(controller.clock.remainingMs.red).toBe(56000);
  });

  it('ends human-vs-bot when the human flags without making a move', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startSoloGame('red'));
    await advance(1000);
    expect(controller.gameResult).toMatchObject({
      winner: 'bot',
      resultScore: '0-1',
      reason: 'timeout',
    });
  });

  it('cancels bot on timeout and discards its late move', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startSoloGame('black'));
    expect(controller.isBotThinking).toBe(true);
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(
      expect.objectContaining({ movetimeMs: 800 }),
    );
    await advance(1000);
    expect(controller.gameResult).toMatchObject({
      winner: 'human',
      resultScore: '0-1',
      reason: 'timeout',
    });
    expect(controller.isBotThinking).toBe(false);
    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(0);
    expect(controller.gameResult?.reason).toBe('timeout');
  });

  it.each([
    { roll: 0.1, color: 'red', botRequests: 0 },
    { roll: 0.9, color: 'black', botRequests: 1 },
  ])(
    'keeps the $color side and the correct PGN record for a random solo start',
    ({ roll, color, botRequests }) => {
      vi.spyOn(Math, 'random').mockReturnValue(roll);
      act(() => controller.startSoloGame('random'));

      expect(controller.actualHumanColor).toBe(color);
      expect(controller.matchStatus).toBe('playing');
      expect(controller.clock.activeColor).toBeNull();
      expect(pgnText).toContain(`[${color === 'red' ? 'RedType' : 'BlackType'} "human"]`);
      expect(opponentEngine.requestMove).toHaveBeenCalledTimes(botRequests);
    },
  );

  it('cancels an in-flight solo move on returning to its lobby, then restarts from that lobby', async () => {
    let resolveOldMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOldMove = resolve;
        }),
    );
    choose(TIME_CONTROLS[0]!);
    act(() => controller.setPlayerSideChoice('black'));
    act(() => controller.startSoloGame());
    expect(controller.isBotThinking).toBe(true);
    expect(controller.clock.activeColor).toBe('red');

    act(() => controller.setupSoloLobby());
    expect(controller.matchStatus).toBe('setup');
    expect(controller.isBotThinking).toBe(false);
    expect(controller.clock.activeColor).toBeNull();
    expect(session.parsedPgn.headers['Site']).toBe('Xiangqi Forge Web');
    expect(session.parsedPgn.headers).not.toHaveProperty('Result');
    await act(async () => {
      resolveOldMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(0);
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);

    act(() => controller.startSoloGame());
    expect(controller.matchStatus).toBe('playing');
    expect(controller.actualHumanColor).toBe('black');
    expect(controller.clock.activeColor).toBe('red');
    expect(session.parsedPgn.headers['Site']).toBe('Xiangqi Forge');
    expect(session.parsedPgn.headers['Result']).toBe('*');
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
  });

  it('remembers the last solo mode across an analysis interlude', () => {
    act(() => controller.selectMode('lab'));
    expect(controller.matchStatus).toBe('setup');
    act(() => controller.selectMode('analysis'));
    expect(controller.gameMode).toBe('analysis');

    act(() => controller.startSoloGame('red'));
    expect(controller.gameMode).toBe('lab');
    expect(controller.botDifficulty).toBe('custom');
    expect(controller.matchStatus).toBe('playing');
    expect(controller.clock.activeColor).toBeNull();
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
  });

  it('restores Red’s clock when taking back the bot’s lone opening move as Black', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startSoloGame('black'));
    await advance(900);
    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(1);
    expect(controller.clock.activeColor).toBe('black');

    act(() => controller.handleUndo());
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.activeColor).toBe('red');
    expect(controller.clock.remainingMs.red).toBe(60000);
    expect(controller.gameResult).toBeNull();
  });

  it('keeps the fresh bot search when restarting a solo match during the previous search', async () => {
    let resolveOldMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOldMove = resolve;
        }),
    );
    choose(TIME_CONTROLS[0]!);
    act(() => controller.setPlayerSideChoice('black'));
    act(() => controller.startSoloGame());
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);

    act(() => controller.handleRestart());
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
    expect(controller.isBotThinking).toBe(true);
    expect(controller.clock.activeColor).toBe('red');
    expect(session.totalPlies).toBe(0);

    await act(async () => {
      resolveOldMove({ uci: 'b3e3' });
    });
    expect(controller.isBotThinking).toBe(true);
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.activeColor).toBe('red');
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
  });

  it('discards an old bot move after restarting a match', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    act(() => controller.startSoloGame('black'));
    act(() => controller.startHumanVsHumanLocalGame());
    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(controller.gameMode).toBe('humanVsHumanLocal');
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.activeColor).toBeNull();
  });

  it('credits the bot increment and hands the clock to the human', async () => {
    choose(TIME_CONTROLS[0]!);
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    act(() => controller.startSoloGame('black'));
    // The engine answers after the bot's minimum delay: the move is played at once.
    await advance(1500);
    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(1);
    expect(controller.clock).toMatchObject({
      activeColor: 'black',
      remainingMs: { red: 59500, black: 60000 },
    });
    await advance(1000);
    expect(controller.clock.remainingMs.black).toBe(59000);
  });

  it('uses both clocks in a bot-vs-bot game and declares timeout without a stale move', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startBotVsBotGame());
    await advance(1000);
    expect(controller.gameResult).toMatchObject({
      winner: 'black',
      reason: 'timeout',
      resultScore: '0-1',
    });
    expect(controller.isBotThinking).toBe(false);
  });

  it('restarts a bot-vs-bot search once and ignores the previous game’s answer', async () => {
    let resolveOldMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOldMove = resolve;
        }),
    );
    act(() => controller.startBotVsBotGame());
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);

    act(() => controller.handleRestart());
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
    expect(controller.isBotThinking).toBe(true);
    await act(async () => {
      resolveOldMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(0);
    expect(controller.isBotThinking).toBe(true);
    expect(controller.clock.activeColor).toBeNull();
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
  });

  it('continues the clock while a mode-change confirmation is open, then stops on confirmation', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    act(() => controller.selectMode('analysis'));
    expect(controller.pendingModeChange).toBe('analysis');
    await advance(500);
    expect(controller.clock.remainingMs.red).toBe(59500);
    act(() => controller.confirmPendingModeChange());
    expect(controller.gameMode).toBe('analysis');
    await advance(60000);
    expect(controller.gameResult).toBeNull();
    expect(controller.clock.remainingMs.red).toBe(59500);
  });

  it('confirms a pending mode change in the same tick and rejects a late bot reply', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    act(() => controller.startSoloGame('black'));
    expect(controller.isBotThinking).toBe(true);
    const cancelsBefore = vi.mocked(opponentEngine.cancel).mock.calls.length;

    // The state update has not rendered yet: confirmation must read pendingModeChangeRef.
    act(() => {
      controller.selectMode('analysis');
      expect(controller.pendingModeChange).toBe('analysis');
      controller.confirmPendingModeChange();
    });
    expect(controller.pendingModeChange).toBeNull();
    expect(controller.gameMode).toBe('analysis');
    expect(controller.clock.activeColor).toBeNull();
    expect(controller.isBotThinking).toBe(false);
    expect(vi.mocked(opponentEngine.cancel).mock.calls.length).toBeGreaterThan(cancelsBefore);

    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(0);
    expect(controller.gameResult).toBeNull();
  });

  it('cancels a delayed game-over modal when leaving the ended match', async () => {
    act(() => controller.startHumanVsHumanLocalGame());
    act(() =>
      controller.handleGameOver({
        winner: 'red',
        reason: 'checkmate',
        resultScore: '1-0',
        terminationCode: 'checkmate',
        totalPlies: 0,
        date: '2026.11.09',
      }),
    );
    expect(controller.gameResult?.reason).toBe('checkmate');
    expect(controller.isGameOverModalOpen).toBe(false);
    expect(pgnText).toContain('[Result "1-0"]');

    act(() => controller.selectMode('analysis'));
    await advance(GAME_OVER_MODAL_DELAY_MS + 1);
    expect(controller.gameMode).toBe('analysis');
    expect(controller.gameResult).toBeNull();
    expect(controller.isGameOverModalOpen).toBe(false);
    expect(controller.clock.activeColor).toBeNull();
  });

  it('runs consecutive bot-vs-bot turns with the matching active camp', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startBotVsBotGame());
    // The engine answers after the bot's minimum delay: the move is played at once.
    await advance(1300);
    await act(async () => {
      resolveMove({ uci: 'b3e3' });
    });
    expect(session.totalPlies).toBe(1);
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(2);
    expect(controller.clock.activeColor).toBe('black');
    expect(controller.clock.remainingMs.red).toBe(59700);
    await advance(1000);
    expect(controller.clock.remainingMs.black).toBe(59000);
  });

  it('does not restart an in-flight bot search on clock ticks or configuration rerenders', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startBotVsBotGame());
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);

    await advance(500); // The active clock refreshes every 100 ms.
    act(() => controller.setBotDifficulty('hard'));
    await advance(500);
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);
    expect(controller.isBotThinking).toBe(true);
    expect(session.totalPlies).toBe(0);
  });

  it('restores the human turn and discards a bot reply after undo during search', async () => {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startSoloGame('red'));
    await advance(500);
    playRed();
    expect(controller.isBotThinking).toBe(true);
    act(() => controller.handleUndo());
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.remainingMs).toEqual({ red: 60000, black: 60000 });
    expect(controller.clock.activeColor).toBe('red');
    await act(async () => {
      resolveMove({ uci: 'b8e8' });
    });
    expect(session.totalPlies).toBe(0);
    expect(controller.isBotThinking).toBe(false);
  });

  it('freezes clocks for every non-timeout result and never overwrites the first result', async () => {
    act(() => controller.startHumanVsHumanLocalGame());
    await advance(500);
    act(() =>
      controller.handleGameOver(
        {
          winner: 'red',
          reason: 'checkmate',
          resultScore: '1-0',
          terminationCode: 'checkmate',
          totalPlies: 0,
          date: '2026.11.09',
        },
        0,
      ),
    );
    const stopped = controller.clock.remainingMs;
    await advance(900000);
    act(() =>
      controller.handleGameOver(
        {
          winner: 'black',
          reason: 'timeout',
          resultScore: '0-1',
          terminationCode: 'timeout',
          totalPlies: 0,
          date: '2026.11.09',
        },
        0,
      ),
    );
    expect(controller.gameResult?.reason).toBe('checkmate');
    expect(controller.clock.activeColor).toBeNull();
    expect(controller.clock.remainingMs).toEqual(stopped);
  });

  it('keeps the first game result when two endings arrive in the same tick', () => {
    act(() => controller.startHumanVsHumanLocalGame());
    const cancelsBefore = vi.mocked(opponentEngine.cancel).mock.calls.length;
    act(() => {
      controller.handleGameOver(
        {
          winner: 'red',
          reason: 'checkmate',
          resultScore: '1-0',
          terminationCode: 'checkmate',
          totalPlies: 0,
          date: '2026.11.09',
        },
        0,
      );
      controller.handleGameOver(
        {
          winner: 'black',
          reason: 'timeout',
          resultScore: '0-1',
          terminationCode: 'timeout',
          totalPlies: 0,
          date: '2026.11.09',
        },
        0,
      );
    });
    expect(controller.gameResult).toMatchObject({ winner: 'red', reason: 'checkmate' });
    expect(controller.clock.activeColor).toBeNull();
    expect(controller.isGameOverModalOpen).toBe(true);
    expect(vi.mocked(opponentEngine.cancel).mock.calls).toHaveLength(cancelsBefore + 1);
    expect(pgnText).toContain('[Result "1-0"]');
    expect(pgnText).not.toContain('[Result "0-1"]');
  });

  it('browsing past positions does not switch the clock or permit historical moves', async () => {
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startHumanVsHumanLocalGame());
    playRed();
    act(() => session.goToFirst());
    expect(session.currentTurn).toBe('red');
    expect(controller.clock.activeColor).toBe('black');
    playRed();
    act(() => controller.handleUndo());
    expect(session.totalPlies).toBe(1);
    await advance(1000);
    expect(controller.clock.remainingMs).toEqual({ red: 61000, black: 59000 });
    act(() => session.goToLast());
    playBlack();
    expect(session.totalPlies).toBe(2);
    expect(controller.clock.activeColor).toBe('red');
  });
});

describe('resignation confirmation (PREF-03)', () => {
  it('asks before resigning, keeps the clock running and keeps the match when cancelled', async () => {
    vi.mocked(opponentEngine.requestMove).mockResolvedValueOnce({ uci: 'b8e8' });
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startSoloGame('red'));
    expect(controller.canResign).toBe(false);
    playRed();
    await advance(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs + 1);
    expect(session.totalPlies).toBe(2);
    expect(controller.canResign).toBe(true);

    act(() => controller.requestResign());
    expect(controller.pendingResign).toBe(true);
    expect(controller.gameResult).toBeNull();

    // The question must not buy thinking time: the clock keeps running under it.
    const before = controller.clock.remainingMs.red;
    await advance(1000);
    expect(before - controller.clock.remainingMs.red).toBeGreaterThanOrEqual(1000);
    expect(controller.pendingResign).toBe(true);

    act(() => controller.cancelResign());
    expect(controller.pendingResign).toBe(false);
    expect(controller.gameResult).toBeNull();
    expect(session.totalPlies).toBe(2);
  });

  it('ends the game on resignation only once confirmed', async () => {
    vi.mocked(opponentEngine.requestMove).mockResolvedValueOnce({ uci: 'b8e8' });
    choose(TIME_CONTROLS[0]!);
    act(() => controller.startSoloGame('red'));
    playRed();
    await advance(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs + 1);

    act(() => controller.requestResign());
    expect(controller.gameResult).toBeNull();
    act(() => controller.confirmResign());

    expect(controller.pendingResign).toBe(false);
    expect(controller.gameResult).toMatchObject({ reason: 'resignation', winner: 'bot' });
  });

  it('never opens the question when resigning is not offered', () => {
    // The bot is thinking: resigning is disabled, so the question must not open.
    act(() => controller.startSoloGame('black'));
    expect(controller.canResign).toBe(false);

    act(() => controller.requestResign());
    expect(controller.pendingResign).toBe(false);
    expect(controller.gameResult).toBeNull();
  });

  it('closes the question when the clock runs out while it is open', async () => {
    choose({ id: 'custom', initialSeconds: 2, incrementSeconds: 0 });
    act(() => controller.startHumanVsHumanLocalGame());
    act(() => controller.requestResign());
    expect(controller.pendingResign).toBe(true);

    await advance(2000);
    expect(controller.gameResult).toMatchObject({ reason: 'timeout' });
    expect(controller.pendingResign).toBe(false);
  });
});

describe('what the bot is asked to search with', () => {
  it.each(['easy', 'medium', 'hard', 'expert'] as const)(
    "asks the opponent's engine with the search limits of the %s bot",
    (difficulty) => {
      const preset = BOT_DIFFICULTY_PRESETS[difficulty];
      act(() => controller.setBotDifficulty(difficulty));
      act(() => controller.startSoloGame('black'));

      expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);
      expect(opponentEngine.requestMove).toHaveBeenCalledWith(
        expect.objectContaining({
          nodes: preset.nodes,
          depth: preset.depth,
          movetimeMs: preset.movetimeMs,
          multiPv: preset.multiPv,
          level: preset.skillLevel,
        }),
      );
    },
  );

  it("freezes a running solo bot's resources and applies a settings change to the next match only", async () => {
    // A desktop host, so the requested threads and hash are not clamped.
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      maxTouchPoints: 0,
      hardwareConcurrency: 8,
    });
    let threads = 2;
    let hashSizeMb = 64;
    vi.spyOn(engineService, 'getSettings').mockImplementation(() => ({
      ...DEFAULT_ENGINE_SETTINGS,
      threads,
      hashSizeMb,
    }));
    const request = vi.mocked(opponentEngine.requestMove);
    request.mockResolvedValueOnce({ uci: 'b3e3' });
    request.mockImplementation(() => new Promise(() => {}));

    act(() => controller.startSoloGame('black'));
    expect(request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ threads: 2, hashSizeMb: 64 }),
    );

    // « Appliquer » during the match: the stored settings change at once…
    threads = 6;
    hashSizeMb = 512;

    await advance(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs + 1);
    expect(session.totalPlies).toBe(1);
    playBlack();
    // …but the bot already playing keeps the resources frozen when it started.
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ threads: 2, hashSizeMb: 64 }),
    );

    // The next match starts from the current settings.
    act(() => controller.startSoloGame('black'));
    expect(request).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ threads: 6, hashSizeMb: 512 }),
    );
    vi.unstubAllGlobals();
  });

  it('freezes the resources again when a saved match is resumed, keeping the saved engine build', async () => {
    let threads = 2;
    let hashSizeMb = 64;
    vi.spyOn(engineService, 'getSettings').mockImplementation(() => ({
      ...DEFAULT_ENGINE_SETTINGS,
      threads,
      hashSizeMb,
    }));
    const request = vi.mocked(opponentEngine.requestMove);
    let answerLast: ((move: { uci: string }) => void) | null = null;
    request.mockImplementation(
      () =>
        new Promise((resolve) => {
          answerLast = resolve;
        }),
    );

    act(() => controller.startSoloGame('red'));
    playRed();
    const captured = controller.captureHumanVsBotMatch()!;
    const saved = {
      ...captured,
      opponent: { ...captured.opponent, engine: 'fairy-stockfish-nnue' as const },
    };
    act(() => controller.requestGoHome(true));

    // Settings changed while no match was running: the resumed match starts from them.
    threads = 6;
    hashSizeMb = 512;
    act(() => expect(controller.resumeHumanVsBotGame(saved)).toBe(true));
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ engine: 'fairy-stockfish-nnue', threads: 6, hashSizeMb: 512 }),
    );

    // « Appliquer » again during the resumed match: the running bot keeps its resources.
    threads = 9;
    hashSizeMb = 1024;
    await act(async () => {
      answerLast!({ uci: 'b8e8' });
    });
    await advance(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs + 1);
    expect(session.totalPlies).toBe(2);
    act(() => controller.handleSquareClick({ col: 0, row: 3 }));
    act(() => controller.handleSquareClick({ col: 0, row: 4 }));
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ engine: 'fairy-stockfish-nnue', threads: 6, hashSizeMb: 512 }),
    );
  });

  it("asks the opponent's engine with the limits the player set for the custom bot of the laboratory", () => {
    act(() =>
      controller.setCustomBotSettings({
        ...DEFAULT_BOT_CUSTOM_SETTINGS,
        nodes: 5000,
        depth: 6,
        movetimeSeconds: 1.5,
        minMoveDelaySeconds: 0,
        multiPv: 3,
        skillLevel: 7,
      }),
    );
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('black'));

    expect(opponentEngine.requestMove).toHaveBeenCalledWith(
      expect.objectContaining({ nodes: 5000, depth: 6, movetimeMs: 1500, multiPv: 3, level: 7 }),
    );
  });
});

describe('pace of the bot', () => {
  /** A request the test answers when it chooses to. */
  function pendingMove(): { answer: (uci: string) => Promise<void> } {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    return {
      answer: (uci) =>
        act(async () => {
          resolveMove({ uci });
        }),
    };
  }

  it("holds a move found early until the bot's minimum delay has passed, on the bot's clock", async () => {
    const engine = pendingMove();
    choose(TIME_CONTROLS[0]!);
    // Maître Zhang, the default bot, takes at least 800 ms over a move.
    expect(BOT_DIFFICULTY_PRESETS.medium.minMoveDelayMs).toBe(800);
    act(() => controller.startSoloGame('black'));

    await advance(100);
    await engine.answer('b3e3');
    expect(session.totalPlies).toBe(0);
    expect(controller.isBotThinking).toBe(true);

    await advance(699);
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.activeColor).toBe('red');

    await advance(1);
    expect(session.totalPlies).toBe(1);
    expect(controller.isBotThinking).toBe(false);
    // One minute, plus the one-second increment, minus the 800 ms of the delay.
    expect(controller.clock).toMatchObject({
      activeColor: 'black',
      remainingMs: { red: 60200, black: 60000 },
    });
  });

  it.each(['easy', 'medium', 'hard', 'expert'] as const)(
    'makes the %s bot wait for its own minimum delay',
    async (difficulty) => {
      const delay = BOT_DIFFICULTY_PRESETS[difficulty].minMoveDelayMs;
      const engine = pendingMove();
      act(() => controller.setBotDifficulty(difficulty));
      act(() => controller.startSoloGame('black'));
      await engine.answer('b3e3');

      await advance(delay - 1);
      expect(session.totalPlies).toBe(0);
      await advance(1);
      expect(session.totalPlies).toBe(1);
    },
  );

  it('plays at once the move of a bot without a minimum delay', async () => {
    const engine = pendingMove();
    act(() =>
      controller.setCustomBotSettings({ ...DEFAULT_BOT_CUSTOM_SETTINGS, minMoveDelaySeconds: 0 }),
    );
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('black'));

    await engine.answer('b3e3');

    expect(session.totalPlies).toBe(1);
  });

  it('applies the minimum delay the player set for the custom bot', async () => {
    const engine = pendingMove();
    act(() =>
      controller.setCustomBotSettings({
        ...DEFAULT_BOT_CUSTOM_SETTINGS,
        movetimeSeconds: 5,
        minMoveDelaySeconds: 2.5,
      }),
    );
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('black'));
    await engine.answer('b3e3');

    await advance(2499);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);
  });

  it('honours the minimum delay even when it exceeds the bot maximum search time', async () => {
    const engine = pendingMove();
    // Search stops at 1 s, presentation wait still honours the requested 3 s delay.
    act(() =>
      controller.setCustomBotSettings({
        ...DEFAULT_BOT_CUSTOM_SETTINGS,
        movetimeSeconds: 1,
        minMoveDelaySeconds: 3,
      }),
    );
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('black'));
    await engine.answer('b3e3');

    await advance(2999);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);
  });

  it('shortens the delay when little time is left, so that the bot does not lose on time by waiting', async () => {
    const engine = pendingMove();
    // One second on the clock: the move is allowed 800 ms, less than the 1 s of the bot.
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.setBotDifficulty('hard'));
    act(() => controller.startSoloGame('black'));
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(
      expect.objectContaining({ movetimeMs: 800 }),
    );

    await advance(100);
    await engine.answer('b3e3');
    await advance(699);
    expect(session.totalPlies).toBe(0);
    await advance(1);

    expect(session.totalPlies).toBe(1);
    expect(controller.gameResult).toBeNull();
    expect(controller.clock).toMatchObject({ activeColor: 'black', remainingMs: { red: 200 } });
  });

  it('does not play a move held back when the game was replaced meanwhile', async () => {
    const engine = pendingMove();
    act(() => controller.startSoloGame('black'));
    await engine.answer('b3e3');
    await advance(300);

    act(() => controller.startHumanVsHumanLocalGame());
    await advance(5000);

    expect(controller.gameMode).toBe('humanVsHumanLocal');
    expect(session.totalPlies).toBe(0);
  });

  it('counts a move held back as the bot thinking: a resignation waits for the move', async () => {
    const engine = pendingMove();
    act(() => controller.startSoloGame('black'));
    await engine.answer('b3e3');
    await advance(300);

    // As during the search itself, the person cannot resign before the bot has played.
    act(() => controller.handleResign());
    expect(controller.gameResult).toBeNull();

    await advance(500);
    expect(session.totalPlies).toBe(1);
    act(() => controller.handleResign());
    expect(controller.gameResult?.reason).toBe('resignation');
  });

  it('paces both sides of a bot-vs-bot game', async () => {
    vi.mocked(opponentEngine.requestMove)
      .mockResolvedValueOnce({ uci: 'b3e3' })
      .mockResolvedValueOnce({ uci: 'b8e8' });
    act(() => controller.startBotVsBotGame());

    await advance(799);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);

    await advance(799);
    expect(session.totalPlies).toBe(1);
    await advance(1);
    expect(session.totalPlies).toBe(2);
  });
});

it('captures the live humanVsBot head and an up-to-date clock while browsing history', async () => {
  expect(controller.captureHumanVsBotMatch()).toBeNull();
  choose(TIME_CONTROLS[0]!);
  act(() => controller.startSoloGame('red'));
  await advance(2_000);
  playRed();
  expect(session.totalPlies).toBe(1);
  act(() => session.goToFirst());
  expect(session.currentPly).toBe(0);
  vi.setSystemTime(Date.now() + 1_250);

  const saved = controller.captureHumanVsBotMatch();
  expect(saved).toMatchObject({
    version: 2,
    humanColor: 'red',
    pgn: movesToUciMovetext([{ from: { col: 1, row: 2 }, to: { col: 4, row: 2 } }]),
    opponent: { persona: 'medium', nodes: BOT_DIFFICULTY_PRESETS.medium.nodes },
    clock: { control: TIME_CONTROLS[0], remainingMs: { red: 59_000, black: 58_750 } },
  });
  expect(session.currentPly).toBe(0);
  expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);
  vi.setSystemTime(Date.now() + 58_750);
  expect(controller.captureHumanVsBotMatch()).toBeNull();
});

it('resumes a saved bot turn with fresh timing and exactly one request using the saved opponent', async () => {
  choose(TIME_CONTROLS[0]!);
  act(() => controller.startSoloGame('red'));
  playRed();
  const fenAtCapture = session.currentGame.getFen();
  const captured = controller.captureHumanVsBotMatch()!;
  const saved = {
    ...captured,
    opponent: {
      ...captured.opponent,
      persona: 'easy' as const,
      engine: 'fairy-stockfish-nnue' as const,
      nodes: 4321,
    },
  };
  const request = vi.mocked(opponentEngine.requestMove);
  request.mockClear();
  act(() => controller.requestGoHome(true));
  await advance(120_000);
  expect(controller.matchStatus).toBe('idle');
  request.mockResolvedValueOnce({ uci: 'h8e8' });
  act(() => expect(controller.resumeHumanVsBotGame(saved)).toBe(true));
  expect(controller.botDifficulty).toBe('easy');
  expect(controller.resumePly).toBe(1);
  expect(controller.clock.remainingMs).toEqual(saved.clock.remainingMs);
  expect(session.currentGame.getFen()).toBe(fenAtCapture);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenLastCalledWith(
    expect.objectContaining({ engine: 'fairy-stockfish-nnue', nodes: 4321, fen: fenAtCapture }),
  );
  act(() => controller.handleUndo());
  expect(session.totalPlies).toBe(1);
  await advance(saved.opponent.minMoveDelayMs + 1);
  expect(session.totalPlies).toBe(2);
  expect(request).toHaveBeenCalledTimes(1);
  expect(controller.captureHumanVsBotMatch()?.opponent).toEqual(saved.opponent);
});

it('does not capture a humanVsBot game after resignation', () => {
  act(() => controller.startSoloGame('red'));
  expect(controller.captureHumanVsBotMatch()).not.toBeNull();
  act(() => controller.handleResign());
  expect(controller.gameResult).not.toBeNull();
  expect(controller.captureHumanVsBotMatch()).toBeNull();
});

it('plays an untimed simulation with the locked search limits and engine of each side', async () => {
  const draft = createSimulationSetup();
  const red = { ...draft.bots.red, minMoveDelayMs: 300 };
  const black = {
    ...draft.bots.black,
    engine: 'fairy-stockfish-nnue' as const,
    nodes: 40_000,
    minMoveDelayMs: 700,
  };
  const request = vi.mocked(opponentEngine.requestMove);
  request.mockResolvedValueOnce({ uci: 'b3e3' }).mockResolvedValueOnce({ uci: 'b8e8' });
  act(() => controller.startBotVsBotGame({ ...draft, bots: { red, black } }));
  black.nodes = 999;
  expect(session.parsedPgn.headers).toMatchObject({
    RedEngine: 'fairy-stockfish HCE',
    BlackEngine: 'fairy-stockfish NNUE',
    TimeControl: '-',
  });
  expect(controller.clock.activeColor).toBeNull();
  expect(request).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({ engine: 'fairy-stockfish-hce', nodes: 20_000, movetimeMs: 1_500 }),
  );
  await advance(300);
  expect(session.totalPlies).toBe(1);
  expect(request).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ engine: 'fairy-stockfish-nnue', nodes: 40_000 }),
  );
  await advance(699);
  expect(session.totalPlies).toBe(1);
  await advance(1);
  expect(session.totalPlies).toBe(2);
  expect(request).toHaveBeenNthCalledWith(
    3,
    expect.objectContaining({ engine: 'fairy-stockfish-hce', nodes: 20_000 }),
  );
  expect(controller.clock.activeColor).toBeNull();
});

it('freezes a timed simulation during pause and resumes exactly one search at the live head', async () => {
  const request = vi.mocked(opponentEngine.requestMove);
  request.mockResolvedValueOnce({ uci: 'b3e3' }).mockResolvedValueOnce({ uci: 'b8e8' });
  act(() =>
    controller.startBotVsBotGame({ ...createSimulationSetup(), timeControl: TIME_CONTROLS[0]! }),
  );
  await advance(200);
  act(() => controller.toggleBotVsBotPause());
  expect(controller.isBotVsBotPaused).toBe(true);
  const frozen = controller.clock.remainingMs;
  await advance(60_000);
  expect(controller.clock.remainingMs).toEqual(frozen);
  expect(session.totalPlies).toBe(0);
  expect(request).toHaveBeenCalledTimes(1);
  request
    .mockReset()
    .mockResolvedValueOnce({ uci: 'b3e3' })
    .mockImplementation(() => new Promise(() => {}));
  act(() => controller.toggleBotVsBotPause());
  expect(controller.clock.activeColor).toBe('red');
  expect(request).toHaveBeenCalledTimes(1);
  await advance(600);
  expect(session.totalPlies).toBe(1);
  expect(request).toHaveBeenCalledTimes(2);
});

describe('simulation pause and minimum response delay (PREF-06)', () => {
  /** A request the test answers when it chooses to. */
  function controlledMove(): { answer: (uci: string) => Promise<void> } {
    let resolveMove!: (move: { uci: string }) => void;
    vi.mocked(opponentEngine.requestMove).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMove = resolve;
        }),
    );
    return {
      answer: (uci) =>
        act(async () => {
          resolveMove({ uci });
        }),
    };
  }

  it('plays an untimed simulation after a timed match stopped on its flag', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    act(() => controller.startBotVsBotGame());
    await advance(1_000);
    expect(controller.gameResult?.reason).toBe('timeout');

    const draft = createSimulationSetup();
    vi.mocked(opponentEngine.requestMove).mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.startBotVsBotGame(draft));

    // The untimed session never starts the clock: the previous flag must be gone.
    expect(controller.clock).toMatchObject({ activeColor: null, flaggedColor: null });
    await advance(draft.bots.red.minMoveDelayMs);
    expect(session.totalPlies).toBe(1);
    expect(controller.gameResult).toBeNull();
  });

  it('rejects a move that arrives after the flag has fallen', async () => {
    choose({ id: 'custom', initialSeconds: 1, incrementSeconds: 0 });
    const late = controlledMove();
    act(() => controller.startBotVsBotGame());
    await advance(1_200);
    expect(controller.gameResult).toMatchObject({ reason: 'timeout', winner: 'black' });

    await late.answer('b3e3');
    await advance(5_000);
    expect(session.totalPlies).toBe(0);
  });

  it('pauses during the presentation wait, freezing both clocks, then resumes once', async () => {
    const draft = { ...createSimulationSetup(), timeControl: TIME_CONTROLS[0]! };
    const request = vi.mocked(opponentEngine.requestMove);
    const first = controlledMove();
    act(() => controller.startBotVsBotGame(draft));

    await advance(100);
    await first.answer('b3e3');
    await advance(200);
    expect(session.totalPlies).toBe(0);

    act(() => controller.toggleBotVsBotPause());
    expect(controller.isBotVsBotPaused).toBe(true);
    expect(controller.clock.activeColor).toBeNull();
    const frozen = controller.clock.remainingMs;
    await advance(60_000);
    expect(session.totalPlies).toBe(0);
    expect(controller.clock.remainingMs).toEqual(frozen);

    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.toggleBotVsBotPause());
    expect(controller.clock.activeColor).toBe('red');
    // Resuming restarts exactly one search, never a second one per frozen move.
    expect(request).toHaveBeenCalledTimes(2);
    await advance(draft.bots.red.minMoveDelayMs - 1);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);
  });

  it('cancels the search in flight on pause and restarts a single one on resume', async () => {
    const draft = { ...createSimulationSetup(), timeControl: TIME_CONTROLS[1]! };
    const request = vi.mocked(opponentEngine.requestMove);
    act(() => controller.startBotVsBotGame(draft));
    expect(request).toHaveBeenCalledTimes(1);
    await advance(500);

    act(() => controller.toggleBotVsBotPause());
    expect(controller.isBotVsBotPaused).toBe(true);
    expect(controller.isBotThinking).toBe(false);
    await advance(60_000);
    expect(request).toHaveBeenCalledTimes(1);
    expect(session.totalPlies).toBe(0);

    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.toggleBotVsBotPause());
    expect(request).toHaveBeenCalledTimes(2);
    await advance(draft.bots.red.minMoveDelayMs);
    expect(session.totalPlies).toBe(1);
  });

  it('does not pause while the player browses the history, and resumes at the live head', async () => {
    const draft = { ...createSimulationSetup(), timeControl: TIME_CONTROLS[0]! };
    const request = vi.mocked(opponentEngine.requestMove);
    request.mockResolvedValueOnce({ uci: 'b3e3' }).mockResolvedValueOnce({ uci: 'b8e8' });
    act(() => controller.startBotVsBotGame(draft));

    await advance(draft.bots.red.minMoveDelayMs);
    expect(session.totalPlies).toBe(1);
    act(() => session.goToPly(0));
    expect(session.currentPly).toBe(0);
    expect(controller.isBotVsBotPaused).toBe(false);

    await advance(draft.bots.black.minMoveDelayMs);
    expect(session.totalPlies).toBe(2);
    // The consulted move stays on screen while the simulation keeps playing.
    expect(session.currentPly).toBe(0);

    act(() => controller.toggleBotVsBotPause());
    act(() => controller.toggleBotVsBotPause());
    expect(session.currentPly).toBe(2);
    expect(session.totalPlies).toBe(2);
  });

  it('cancels the presentation wait when the simulation restarts', async () => {
    const draft = { ...createSimulationSetup(), timeControl: TIME_CONTROLS[0]! };
    const request = vi.mocked(opponentEngine.requestMove);
    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.startBotVsBotGame(draft));
    await advance(200);
    expect(session.totalPlies).toBe(0);

    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.handleRestart());
    expect(request).toHaveBeenCalledTimes(2);
    await advance(1_000);
    // The abandoned wait never plays its move into the new game.
    expect(session.totalPlies).toBe(1);
  });

  it('pauses and resumes an untimed simulation', async () => {
    const draft = createSimulationSetup();
    const request = vi.mocked(opponentEngine.requestMove);
    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.startBotVsBotGame(draft));
    await advance(draft.bots.red.minMoveDelayMs);
    expect(session.totalPlies).toBe(1);

    act(() => controller.toggleBotVsBotPause());
    expect(controller.isBotVsBotPaused).toBe(true);
    await advance(10_000);
    expect(session.totalPlies).toBe(1);

    request.mockResolvedValueOnce({ uci: 'b8e8' });
    act(() => controller.toggleBotVsBotPause());
    await advance(draft.bots.black.minMoveDelayMs);
    expect(session.totalPlies).toBe(2);
  });

  it('honours the pace of a simulated side beyond its search movetime', async () => {
    const draft = createSimulationSetup();
    const slowPace = { movetimeMs: 500, minMoveDelayMs: 3_000 };
    vi.mocked(opponentEngine.requestMove).mockResolvedValueOnce({ uci: 'b3e3' });
    act(() =>
      controller.startBotVsBotGame({
        ...draft,
        bots: {
          red: { ...draft.bots.red, ...slowPace },
          black: { ...draft.bots.black, ...slowPace },
        },
      }),
    );

    await advance(2999);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);
  });

  it('applies the delay chosen in the humanVsBot preparation without widening the search', async () => {
    act(() => controller.setSoloResponsePaceMs(1_200));
    const request = vi.mocked(opponentEngine.requestMove);
    request.mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.startSoloGame('black'));

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ movetimeMs: 2_000, nodes: 20_000 }),
    );
    await advance(1_199);
    expect(session.totalPlies).toBe(0);
    await advance(1);
    expect(session.totalPlies).toBe(1);
    expect(controller.captureHumanVsBotMatch()?.opponent.minMoveDelayMs).toBe(1_200);
  });

  it('plays at once when the humanVsBot preparation chooses no delay', async () => {
    act(() => controller.setSoloResponsePaceMs(0));
    vi.mocked(opponentEngine.requestMove).mockResolvedValueOnce({ uci: 'b3e3' });
    act(() => controller.startSoloGame('black'));

    await advance(1);
    expect(session.totalPlies).toBe(1);
  });

  // PMB-06: the humanVsBot pause is a true clock freeze, not the simulation's
  // capture + stop + resume patron (which resets the clock history).
  describe('humanVsBot pause (PMB-06)', () => {
    it('freezes the clock, cancels the bot, blocks input and undo, then resumes and re-arms', async () => {
      const requestMove = vi.mocked(opponentEngine.requestMove);
      const cancel = vi.mocked(opponentEngine.cancel);
      choose({ id: 'custom', initialSeconds: 60, incrementSeconds: 0 });
      act(() => controller.startSoloGame('red'));
      playRed();
      expect(session.totalPlies).toBe(1);
      expect(controller.isBotThinking).toBe(true);
      await advance(2_000);

      const cancelsBeforePause = cancel.mock.calls.length;
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(true);
      expect(controller.matchStatus).toBe('playing');
      expect(controller.isBotThinking).toBe(false);
      expect(cancel.mock.calls.length).toBeGreaterThan(cancelsBeforePause);

      const frozenRemaining = controller.clock.remainingMs;
      await advance(10_000);
      expect(controller.clock.remainingMs).toEqual(frozenRemaining);
      expect(controller.gameResult).toBeNull();

      playBlack();
      expect(session.totalPlies).toBe(1);
      act(() => controller.handleUndo());
      expect(session.totalPlies).toBe(1);

      const requestsBeforeResume = requestMove.mock.calls.length;
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(false);
      await advance(5_000);
      expect(requestMove.mock.calls.length).toBeGreaterThan(requestsBeforeResume);
      expect(controller.isBotThinking).toBe(true);

      // Undo reaches back across the pause: the freeze kept the clock history.
      act(() => controller.handleUndo());
      expect(session.totalPlies).toBe(0);
    });

    // Round-2 review B1: the pause lock lives in the handlers themselves, not
    // only in the inert workspace — no surface or shortcut can bypass it.
    it('refuses resign, draw, claim and reconfigure through the handlers while paused', async () => {
      choose({ id: 'custom', initialSeconds: 60, incrementSeconds: 0 });
      act(() => controller.startSoloGame('red'));
      playRed();
      expect(session.totalPlies).toBe(1);
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(true);

      // The bot was cancelled, so only the pause lock keeps resign unavailable.
      expect(controller.canResign).toBe(false);
      act(() => controller.requestResign());
      expect(controller.pendingResign).toBe(false);
      act(() => controller.confirmResign());
      act(() => controller.handleResign());
      expect(controller.gameResult).toBeNull();

      act(() => controller.handleOfferDraw());
      expect(controller.gameResult).toBeNull();
      act(() => controller.handleClaim60MovesDraw());
      expect(controller.gameResult).toBeNull();

      act(() => controller.requestReconfigure());
      expect(controller.pendingModeChange).toBeNull();
      expect(controller.gameMode).toBe('humanVsBot');
      expect(controller.matchStatus).toBe('playing');
      expect(session.totalPlies).toBe(1);
    });

    // Round-2 review B2: a game ending while paused must not leave the flag set.
    it('clears the pause flag when the game ends', async () => {
      choose({ id: 'custom', initialSeconds: 60, incrementSeconds: 0 });
      act(() => controller.startSoloGame('red'));
      playRed();
      await advance(2_000);
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(true);

      act(() =>
        controller.handleGameOver({
          winner: 'black',
          reason: 'resignation',
          resultScore: '0-1',
          terminationCode: 'resignation',
          totalPlies: 1,
          date: '2026.11.09',
        }),
      );
      expect(controller.matchStatus).toBe('ended');
      expect(controller.isHumanVsBotPaused).toBe(false);
    });

    it('discards a late bot answer received while paused and replays the move on resume', async () => {
      const resolvers: Array<(move: { uci: string }) => void> = [];
      vi.mocked(opponentEngine.requestMove).mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvers.push(resolve);
          }),
      );
      act(() => controller.setSoloResponsePaceMs(0));
      choose({ id: 'custom', initialSeconds: 60, incrementSeconds: 0 });
      act(() => controller.startSoloGame('red'));
      playRed();
      await advance(100);
      expect(controller.isBotThinking).toBe(true);
      expect(resolvers).toHaveLength(1);

      act(() => controller.toggleHumanVsBotPause());
      await act(async () => {
        resolvers[0]!({ uci: 'b3e3' });
      });
      expect(session.totalPlies).toBe(1);
      expect(controller.isHumanVsBotPaused).toBe(true);

      act(() => controller.toggleHumanVsBotPause());
      await advance(100);
      expect(resolvers).toHaveLength(2);
      await act(async () => {
        resolvers[1]!({ uci: 'b3e3' });
      });
      expect(session.totalPlies).toBe(2);
      expect(controller.isHumanVsBotPaused).toBe(false);
    });

    it('refuses to pause outside a live human-vs-bot match', () => {
      act(() => controller.startHumanVsHumanLocalGame());
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(false);
      act(() => controller.resetModeState());
      act(() => controller.toggleHumanVsBotPause());
      expect(controller.isHumanVsBotPaused).toBe(false);
    });
  });
});
