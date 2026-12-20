// @vitest-environment happy-dom
/**
 * Tests the laboratory: the mode in which one human plays the custom bot.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  opponentDifficultyInMode,
  useGameModeController,
  type GameMode,
  type GameModeController,
} from '../modules/game-mode';
import {
  useXiangqiGameSession,
  type XiangqiGameSession,
} from '../modules/xiangqi-core/useXiangqiGameSession';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { audioService } from '../modules/audio';
import {
  BOT_DIFFICULTY_PRESETS,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  SoloGamePanel,
  BOT_PRESET_DIFFICULTIES,
  type BotCustomSettings,
  type SoloGamePanelProps,
} from '../modules/solo-game';
import { DEFAULT_TIME_CONTROL } from '@xiangqi-forge/core/time-control';
import { LanguageProvider } from '../modules/i18n';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/** Settings no built-in bot has, so that a request can be told from a bot's. */
const LAB_SETTINGS: BotCustomSettings = {
  ...DEFAULT_BOT_CUSTOM_SETTINGS,
  nodes: 5000,
  depth: 6,
  movetimeSeconds: 1.5,
  minMoveDelaySeconds: 0,
  multiPv: 3,
  skillLevel: 7,
};
const LAB_REQUEST = { nodes: 5000, depth: 6, movetimeMs: 1500, multiPv: 3, level: 7 };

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

describe('opponentDifficultyInMode', () => {
  it('plays the custom bot in the laboratory, whichever difficulty was picked among the bots', () => {
    for (const difficulty of BOT_PRESET_DIFFICULTIES) {
      expect(opponentDifficultyInMode('lab', difficulty)).toBe('custom');
    }
  });

  it('plays the picked difficulty in every other mode', () => {
    for (const mode of ['humanVsBot', 'botVsBot', 'humanVsHumanLocal', 'analysis'] as GameMode[]) {
      for (const difficulty of BOT_PRESET_DIFFICULTIES) {
        expect(opponentDifficultyInMode(mode, difficulty)).toBe(difficulty);
      }
    }
  });
});

describe('a game in the laboratory', () => {
  let controller: GameModeController;
  let session: XiangqiGameSession;

  function Harness() {
    session = useXiangqiGameSession({ initialPgnString: '' });
    controller = useGameModeController({
      ...session,
      initialBotDifficulty: 'easy',
      initialCustomSettings: LAB_SETTINGS,
    });
    return <div />;
  }

  /** Plays Red's central cannon move, as the person. */
  function playRed() {
    act(() => controller.handleSquareClick({ col: 1, row: 2 }));
    act(() => controller.handleSquareClick({ col: 4, row: 2 }));
  }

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

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-12T12:00:00Z'));
    vi.spyOn(opponentEngine, 'requestMove').mockImplementation(() => new Promise(() => {}));
    vi.spyOn(opponentEngine, 'cancel').mockImplementation(() => {});
    vi.spyOn(audioService, 'play').mockImplementation(() => {});
    vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
    act(() =>
      root.render(
        <LanguageProvider>
          <Harness />
        </LanguageProvider>,
      ),
    );
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens on a lobby whose opponent is the custom bot, without asking for a move', () => {
    act(() => controller.selectMode('lab'));

    expect(controller.gameMode).toBe('lab');
    expect(controller.matchStatus).toBe('setup');
    expect(controller.isSoloGame).toBe(true);
    expect(controller.botDifficulty).toBe('custom');
    expect(controller.currentBotName).toBe('Sur-Mesure');
    expect(session.parsedPgn.headers).toMatchObject({ Red: 'Joueur Humain', Black: 'Sur-Mesure' });
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
  });

  it('leaves the pieces alone while the game is being set up', () => {
    act(() => controller.selectMode('lab'));

    act(() => controller.handleSquareClick({ col: 1, row: 2 }));
    expect(session.selectedSquare).toBeNull();

    // A drop the rules refuse: outside the lobby it selects the piece.
    act(() => controller.handlePieceDrop({ col: 1, row: 2 }, { col: 2, row: 3 }));
    expect(session.selectedSquare).toBeNull();

    playRed();
    expect(session.totalPlies).toBe(0);
  });

  it('starts the game in the laboratory and asks the engine with the settings of the custom bot', () => {
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('black'));

    expect(controller.gameMode).toBe('lab');
    expect(controller.matchStatus).toBe('playing');
    expect(session.parsedPgn.headers).toMatchObject({ Red: 'Sur-Mesure', Black: 'Joueur Humain' });
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(expect.objectContaining(LAB_REQUEST));
  });

  it("asks the custom bot for its reply after the person's move", () => {
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('red'));
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();

    playRed();

    expect(session.totalPlies).toBe(1);
    expect(opponentEngine.requestMove).toHaveBeenCalledTimes(1);
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(expect.objectContaining(LAB_REQUEST));
  });

  it("takes back the person's move and the bot's reply together", async () => {
    const engine = pendingMove();
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('red'));
    playRed();
    await engine.answer('b8e8');
    expect(session.totalPlies).toBe(2);

    act(() => controller.handleUndo());

    expect(session.totalPlies).toBe(0);
  });

  it('gives the bot the win when the person resigns', async () => {
    const engine = pendingMove();
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('red'));
    playRed();
    await engine.answer('b8e8');

    act(() => controller.handleResign());

    expect(controller.gameResult).toMatchObject({
      winner: 'bot',
      reason: 'resignation',
      resultScore: '0-1',
    });
  });

  it('keeps the difficulty picked among the bots for the games played outside the laboratory', () => {
    act(() => controller.selectMode('lab'));
    expect(controller.botDifficulty).toBe('custom');

    act(() => controller.selectMode('humanVsBot'));

    expect(controller.gameMode).toBe('humanVsBot');
    expect(controller.botDifficulty).toBe('easy');
    expect(session.parsedPgn.headers).toMatchObject({ Black: 'Novice Li' });

    act(() => controller.startSoloGame('black'));
    const preset = BOT_DIFFICULTY_PRESETS.easy;
    expect(opponentEngine.requestMove).toHaveBeenLastCalledWith(
      expect.objectContaining({
        nodes: preset.nodes,
        depth: preset.depth,
        multiPv: preset.multiPv,
        level: preset.skillLevel,
      }),
    );
  });

  it('restarts in the laboratory, from the lobby as from a game', () => {
    act(() => controller.selectMode('lab'));
    act(() => controller.handleRestart());
    expect(controller.gameMode).toBe('lab');
    expect(controller.matchStatus).toBe('setup');

    act(() => controller.startSoloGame('red'));
    playRed();
    act(() => controller.handleRestart());

    expect(controller.gameMode).toBe('lab');
    expect(controller.matchStatus).toBe('playing');
    expect(session.totalPlies).toBe(0);
  });

  it('opens a new game against the bot in the mode of the last one', () => {
    // Before any such game, the bots' mode.
    act(() => controller.startSoloGame('red'));
    expect(controller.gameMode).toBe('humanVsBot');

    act(() => controller.selectMode('lab', true));
    act(() => controller.startSoloGame('red'));
    act(() => controller.resetModeState());
    expect(controller.gameMode).toBe('analysis');

    act(() => controller.startSoloGame('black'));

    expect(controller.gameMode).toBe('lab');
    expect(opponentEngine.requestMove).toHaveBeenLastCalledWith(
      expect.objectContaining(LAB_REQUEST),
    );
  });

  it('asks before leaving a laboratory game in progress', () => {
    act(() => controller.selectMode('lab'));
    act(() => controller.startSoloGame('red'));
    playRed();

    act(() => controller.selectMode('analysis'));

    expect(controller.gameMode).toBe('lab');
    expect(controller.pendingModeChange).toBe('analysis');
  });
});

describe('SoloGamePanel: the opponent of the laboratory', () => {
  const baseProps: SoloGamePanelProps = {
    playerSide: 'red',
    onSideChange: () => {},
    difficulty: 'custom',
    onDifficultyChange: () => {},
    customSettings: { ...LAB_SETTINGS, nodes: 50000, minMoveDelaySeconds: 0.8 },
    onOpenCustomSettings: () => {},
    onResign: () => {},
    onOfferDraw: () => {},
    onStartNewGame: () => {},
    onDownloadPgn: () => {},
    isBotThinking: false,
    gameInProgress: false,
    drawNotification: null,
    matchStatus: 'setup',
    timeControl: { ...DEFAULT_TIME_CONTROL },
    onTimeControlChange: () => {},
    onConfigureNewGame: () => {},
  };

  function renderPanel(props: Partial<SoloGamePanelProps>) {
    act(() =>
      root.render(
        <LanguageProvider>
          <SoloGamePanel {...baseProps} {...props} />
        </LanguageProvider>,
      ),
    );
  }

  const text = (testId: string): string | undefined =>
    host.querySelector(`[data-testid="${testId}"]`)?.textContent?.replace(/\s+/g, ' ').trim();

  it('shows the custom bot with each of its search settings instead of the bots to pick from', () => {
    renderPanel({ opponentChoice: 'settings' });

    expect(host.querySelector('[data-testid="lab-opponent"]')).not.toBeNull();
    expect(host.querySelector('[data-testid^="solo-difficulty-"]')).toBeNull();
    expect(text('lab-opponent')).toContain('Sur-Mesure');
    // Figures as French writes them: a narrow no-break space groups thousands.
    expect(text('lab-opponent-nodes')).toMatch(/^50\s000$/u);
    expect(text('lab-opponent-multiPv')).toBe('3');
    expect(text('lab-opponent-skillLevel')).toBe('7 / 20');
    expect(text('lab-opponent-depth')).toMatch(/^6 /);
    expect(text('lab-opponent-movetime')).toBe('1,5s');
    expect(text('lab-opponent-minMoveDelay')).toBe('0,8s');
  });

  it('says so when the custom bot has no node limit', () => {
    renderPanel({ opponentChoice: 'settings', customSettings: { ...LAB_SETTINGS, nodes: 0 } });

    expect(text('lab-opponent-nodes')).toBe('Sans limite');
  });

  it('opens the settings of the custom bot from its button', () => {
    const onOpenCustomSettings = vi.fn();
    renderPanel({ opponentChoice: 'settings', onOpenCustomSettings });

    act(() =>
      host.querySelector<HTMLButtonElement>('[data-testid="lab-opponent-settings-btn"]')?.click(),
    );

    expect(onOpenCustomSettings).toHaveBeenCalledTimes(1);
  });

  it('keeps the side, time control and start controls of a game against the bot', () => {
    const onStartNewGame = vi.fn();
    renderPanel({ opponentChoice: 'settings', onStartNewGame });

    for (const testId of [
      'solo-panel',
      'solo-side-red',
      'solo-side-random',
      'solo-side-black',
      'active-time-control',
    ]) {
      expect(host.querySelector(`[data-testid="${testId}"]`), testId).not.toBeNull();
    }
    act(() => host.querySelector<HTMLButtonElement>('[data-testid="solo-start-btn"]')?.click());
    expect(onStartNewGame).toHaveBeenCalledTimes(1);
  });

  it('offers the bots, and no settings card, when the opponent is picked among the difficulties', () => {
    renderPanel({ difficulty: 'medium' });

    expect(host.querySelector('[data-testid="lab-opponent"]')).toBeNull();
    expect(host.querySelector('[data-testid="lab-opponent-settings-btn"]')).toBeNull();
    for (const difficulty of ['easy', 'medium', 'hard', 'expert']) {
      expect(
        host.querySelector(`[data-testid="solo-difficulty-${difficulty}"]`),
        difficulty,
      ).not.toBeNull();
    }
  });

  it('does not offer to change bot during a laboratory game', () => {
    renderPanel({ opponentChoice: 'settings', matchStatus: 'playing', gameInProgress: true });
    expect(text('solo-start-btn')).toBe('Nouvelle partie');

    renderPanel({ difficulty: 'medium', matchStatus: 'playing', gameInProgress: true });
    expect(text('solo-start-btn')).toBe('Nouvelle partie');
  });

  it('calls onConfigureNewGame without passing any mouse event arguments when clicking restart/change bot', () => {
    const onConfigureNewGame = vi.fn();
    renderPanel({
      difficulty: 'medium',
      matchStatus: 'playing',
      gameInProgress: true,
      onConfigureNewGame,
    });
    act(() => host.querySelector<HTMLButtonElement>('[data-testid="solo-start-btn"]')?.click());

    expect(onConfigureNewGame).toHaveBeenCalledTimes(1);
    expect(onConfigureNewGame).toHaveBeenCalledWith();
  });
});
