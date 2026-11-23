/**
 * Tests game-mode controller transitions and their effects on the active game session.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { useXiangqiGameSession } from '../modules/xiangqi-core/useXiangqiGameSession';
import {
  useGameModeController,
  type GameModeController,
} from '../modules/game-mode/useGameModeController';
import type { GameMode } from '@xiangqi-forge/core/game-mode';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';
import type { BotPresetDifficulty, BotCustomSettings } from '../modules/solo-game';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import { opponentEngine } from '../modules/engine/opponent-engine';

describe('useGameModeController Hook', () => {
  interface HarnessResult {
    controller: GameModeController;
    flippedStates: boolean[];
    resetAuxiliaryCalls: { count: number };
    lastPgnUpdated: { current: ParsedPgn | null };
    lastPlyUpdated: { current: number | null };
    /** Number of moves of the game the harness session holds. */
    gameLength: number;
  }

  const renderGameModeControllerHarness = (options?: {
    initialGameMode?: GameMode;
    currentPly?: number;
    currentEvaluation?: EngineEvaluation | null;
    getEvaluationUpTo?: (ply: number) => EngineEvaluation | null;
    initialHumanColor?: PieceColor;
    initialBotDifficulty?: BotPresetDifficulty;
    initialCustomSettings?: BotCustomSettings;
    customGame?: XiangqiGame;
  }): HarnessResult => {
    let capturedController: GameModeController | null = null;
    const flippedStates: boolean[] = [];
    const resetAuxiliaryCalls = { count: 0 };
    const lastPgnUpdated: { current: ParsedPgn | null } = { current: null };
    const lastPlyUpdated: { current: number | null } = { current: null };
    let gameLength = 0;

    const TestHarness: React.FC = () => {
      const session = useXiangqiGameSession();
      gameLength = session.totalPlies;
      const currentGame = options?.customGame ?? session.currentGame;
      const controller = useGameModeController({
        currentGame,
        currentPly: options?.currentPly ?? session.currentPly,
        totalPlies: session.totalPlies,
        currentTurn: session.currentTurn,
        parsedPgn: session.parsedPgn,
        setParsedPgn: (update) => {
          if (typeof update === 'function') {
            lastPgnUpdated.current = update(session.parsedPgn);
          } else {
            lastPgnUpdated.current = update;
          }
        },
        setCurrentPly: (update) => {
          if (typeof update === 'function') {
            lastPlyUpdated.current = update(session.currentPly);
          } else {
            lastPlyUpdated.current = update;
          }
        },
        selectedSquare: session.selectedSquare,
        setSelectedSquare: session.setSelectedSquare,
        setIsPlaying: session.setIsPlaying,
        currentEvaluation: options?.currentEvaluation ?? null,
        getEvaluationUpTo: options?.getEvaluationUpTo,
        initialGameMode: options?.initialGameMode,
        initialHumanColor: options?.initialHumanColor,
        initialBotDifficulty: options?.initialBotDifficulty,
        initialCustomSettings: options?.initialCustomSettings,
        onBoardFlipChange: (flipped) => {
          flippedStates.push(flipped);
        },
        onResetAuxiliaryState: () => {
          resetAuxiliaryCalls.count++;
        },
      });

      capturedController = controller;
      return React.createElement('div', null, controller.gameMode);
    };

    ReactDOMServer.renderToString(React.createElement(TestHarness));

    if (!capturedController) {
      throw new Error('Failed to capture GameModeController');
    }

    return {
      controller: capturedController,
      flippedStates,
      resetAuxiliaryCalls,
      lastPgnUpdated,
      lastPlyUpdated,
      gameLength,
    };
  };

  it('should initialize in analysis mode by default with standard difficulty', () => {
    const { controller } = renderGameModeControllerHarness();

    expect(controller.gameMode).toBe('analysis');
    expect(controller.isSoloGame).toBe(false);
    expect(controller.botDifficulty).toBe('medium');
    expect(controller.playerSideChoice).toBe('red');
    expect(controller.actualHumanColor).toBe('red');
    expect(controller.isBotThinking).toBe(false);
    expect(controller.gameResult).toBeNull();
    expect(controller.isGameOverModalOpen).toBe(false);
  });

  it('should configure local human-vs-human match properly on startHumanVsHumanLocalGame', () => {
    const { controller, resetAuxiliaryCalls, flippedStates, lastPgnUpdated, lastPlyUpdated } =
      renderGameModeControllerHarness();

    controller.startHumanVsHumanLocalGame();

    expect(resetAuxiliaryCalls.count).toBe(1);
    expect(flippedStates).toContain(false);
    expect(lastPgnUpdated.current?.metadata.event).toBe('Partie Locale (PvP)');
    expect(lastPgnUpdated.current?.metadata.red).toBe('Joueur 1 (Rouge)');
    expect(lastPgnUpdated.current?.metadata.black).toBe('Joueur 2 (Noir)');
    expect(lastPlyUpdated.current).toBe(0);
  });

  it('should configure human-vs-bot match properly on startSoloGame with Black side', () => {
    const { controller, flippedStates, lastPgnUpdated, lastPlyUpdated } =
      renderGameModeControllerHarness();

    controller.startSoloGame('black', 'hard');

    expect(flippedStates).toContain(true); // Flipped board for black side
    expect(lastPgnUpdated.current?.metadata.event).toBe('Partie vs Commandant Chen');
    expect(lastPgnUpdated.current?.metadata.black).toBe('Joueur Humain');
    expect(lastPgnUpdated.current?.metadata.red).toBe('Commandant Chen');
    expect(lastPgnUpdated.current?.headers['RedType']).toBe('program');
    expect(lastPgnUpdated.current?.headers['BlackType']).toBe('human');
    expect(lastPgnUpdated.current?.headers['RedEngine']).toBe('Fairy-Stockfish 14');
    expect(lastPgnUpdated.current?.headers['RedTitle']).toBe('Maître Régional');
    expect(lastPgnUpdated.current?.headers['RedElo']).toBe('1800');
    expect(lastPgnUpdated.current?.metadata.redType).toBe('program');
    expect(lastPgnUpdated.current?.metadata.whiteType).toBe('program');
    expect(lastPgnUpdated.current?.metadata.blackType).toBe('human');
    expect(lastPgnUpdated.current?.metadata.redEngine).toBe('Fairy-Stockfish 14');
    expect(lastPgnUpdated.current?.metadata.redTitle).toBe('Maître Régional');
    expect(lastPlyUpdated.current).toBe(0);
  });

  it('should reject early draw offer when currentPly < 10 in live game', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 4,
    });

    controller.handleOfferDraw();

    // No game over should be triggered
    expect(lastPgnUpdated.current).toBeNull();
  });

  it('should accept mutual draw in local human-vs-human mode when currentPly >= 10', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsHumanLocal',
      currentPly: 12,
    });

    controller.handleOfferDraw();

    expect(lastPgnUpdated.current?.metadata.result).toBe('1/2-1/2');
  });

  it('should accept draw in human-vs-bot when the bot is losing (human advantage, Math.abs removed)', () => {
    // Human is Red (default), bot is Black.
    // scoreRed = +2.50 means Red is winning, bot is down -250 cp.
    const mockEval: EngineEvaluation = {
      fen: '',
      depth: 12,
      seldepth: 14,
      nps: 100000,
      nodes: 50000,
      timeMs: 500,
      isSearching: false,
      score: { type: 'cp', value: 250, scoreRed: 2.5, formatted: '+2.50' },
      pvUci: [],
      pvMoves: [],
    };

    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 14,
      currentEvaluation: mockEval,
    });

    controller.handleOfferDraw();

    // The bot is losing, so it must gladly accept the draw!
    expect(lastPgnUpdated.current?.metadata.result).toBe('1/2-1/2');
    expect(controller.gameResult?.reason).toBe('draw_agreement');
    expect(controller.gameResult?.terminationParams?.player).toBe('Maître Zhang');
    expect(controller.gameResult?.terminationCode).toBe('draw_agreed');
  });

  it('judges a draw offer on the last position of the game, not on the move being looked at', () => {
    // Human is Red, bot is Black. The harness looks at ply 14 of a longer game and
    // offers an evaluation that would make the bot accept; the evaluation asked for
    // the last position of the game makes it refuse.
    const evaluation = (scoreRed: number): EngineEvaluation => ({
      fen: '',
      depth: 12,
      seldepth: 14,
      nps: 100000,
      nodes: 50000,
      timeMs: 500,
      isSearching: false,
      score: { type: 'cp', value: scoreRed * 100, scoreRed, formatted: '' },
      pvUci: [],
      pvMoves: [],
    });
    const getEvaluationUpTo = vi.fn((_ply: number) => evaluation(-2.1));

    const { controller, lastPgnUpdated, gameLength } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 14,
      currentEvaluation: evaluation(2.5),
      getEvaluationUpTo,
    });

    controller.handleOfferDraw();

    expect(gameLength).toBeGreaterThan(14);
    expect(getEvaluationUpTo).toHaveBeenCalledWith(gameLength);
    expect(lastPgnUpdated.current).toBeNull();
    expect(controller.drawOfferNotification).toContain('refuse la nulle');
  });

  it('should refuse draw in human-vs-bot when the bot is winning and show bot name in notification', () => {
    // Human is Red, bot is Black.
    // scoreRed = -2.10 means Black (bot) is winning by +210 cp (above the 120 cp threshold).
    const mockEval: EngineEvaluation = {
      fen: '',
      depth: 12,
      seldepth: 14,
      nps: 100000,
      nodes: 50000,
      timeMs: 500,
      isSearching: false,
      score: { type: 'cp', value: -210, scoreRed: -2.1, formatted: '-2.10' },
      pvUci: [],
      pvMoves: [],
    };

    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 16,
      currentEvaluation: mockEval,
    });

    controller.handleOfferDraw();

    // Game should NOT end
    expect(lastPgnUpdated.current).toBeNull();
    // Notification must state that the bot refuses, naming the active persona (Maître Zhang)
    expect(controller.drawOfferNotification).toContain('Maître Zhang refuse la nulle');
    expect(controller.drawOfferNotification).toContain('avantage');
  });

  it('should evaluate correctly from bot perspective when human plays Black and bot is Red', () => {
    // Bot is Red, human is Black.
    // scoreRed = +2.20 means Red (bot) is winning by +220 cp.
    const mockEval: EngineEvaluation = {
      fen: '',
      depth: 12,
      seldepth: 14,
      nps: 100000,
      nodes: 50000,
      timeMs: 500,
      isSearching: false,
      score: { type: 'cp', value: 220, scoreRed: 2.2, formatted: '+2.20' },
      pvUci: [],
      pvMoves: [],
    };

    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 16,
      currentEvaluation: mockEval,
      initialHumanColor: 'black',
    });

    controller.handleOfferDraw();

    // Bot is winning, refuses draw
    expect(lastPgnUpdated.current).toBeNull();
    expect(controller.drawOfferNotification).toContain('Maître Zhang refuse la nulle');
  });

  it('should respect the draw acceptance threshold of the custom bot in the laboratory', () => {
    // Human is Red, bot is Black.
    // scoreRed = -1.80 means Black (bot) is winning by +180 cp.
    // Standard threshold is 120 cp (would refuse), but custom threshold is set to 250 cp.
    const mockEval: EngineEvaluation = {
      fen: '',
      depth: 12,
      seldepth: 14,
      nps: 100000,
      nodes: 50000,
      timeMs: 500,
      isSearching: false,
      score: { type: 'cp', value: -180, scoreRed: -1.8, formatted: '-1.80' },
      pvUci: [],
      pvMoves: [],
    };

    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'lab',
      currentPly: 16,
      currentEvaluation: mockEval,
      initialCustomSettings: {
        nodes: 0,
        multiPv: 4,
        skillLevel: 10,
        depth: 8,
        movetimeSeconds: 2,
        minMoveDelaySeconds: 0,
        threads: 2,
        hashSizeMb: 64,
        model: 'stockfish-nnue-full',
        drawAcceptanceThresholdCp: 250, // Higher threshold allows accepting draw even at +180 cp
      },
    });

    controller.handleOfferDraw();

    // Custom threshold of 250 cp >= 180 cp -> Bot accepts the draw!
    expect(lastPgnUpdated.current?.metadata.result).toBe('1/2-1/2');
    expect(controller.gameResult?.terminationParams?.player).toBe('Sur-Mesure');
    expect(controller.gameResult?.terminationCode).toBe('draw_agreed');
  });

  it('should handle resignation cleanly in human-vs-bot mode', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 8,
    });

    controller.handleResign();

    expect(lastPgnUpdated.current?.metadata.result).toBe('0-1');
  });

  it('releases the opponent engine when the match ends by resignation', () => {
    const { controller } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 8,
    });
    const release = vi.spyOn(opponentEngine, 'releaseIdle');

    controller.handleResign();

    expect(release).toHaveBeenCalledTimes(1);
    release.mockRestore();
  });

  it('releases the opponent engine only once when the same ending is reported twice', () => {
    const { controller } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 8,
    });
    const release = vi.spyOn(opponentEngine, 'releaseIdle');

    controller.handleResign();
    controller.handleGameOver({
      winner: 'bot',
      reason: 'checkmate',
      resultScore: '0-1',
      terminationCode: 'checkmate',
      totalPlies: 8,
      date: '2026.11.23',
    });

    expect(release).toHaveBeenCalledTimes(1);
    release.mockRestore();
  });

  it('releases the opponent engine when the match ends by a claimed 60-move draw', () => {
    const fen120 = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 120 61';
    const { controller } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      customGame: new XiangqiGame(fen120),
      currentPly: 120,
    });
    const release = vi.spyOn(opponentEngine, 'releaseIdle');

    controller.handleClaim60MovesDraw();

    expect(release).toHaveBeenCalledTimes(1);
    release.mockRestore();
  });

  it('releases the opponent engine when the mode resets to analysis', () => {
    const { controller } = renderGameModeControllerHarness({ initialGameMode: 'humanVsBot' });
    const release = vi.spyOn(opponentEngine, 'releaseIdle');

    controller.resetModeState();

    expect(release).toHaveBeenCalledTimes(1);
    release.mockRestore();
  });

  it('keeps the opponent engine alive while the match is running', () => {
    const { controller } = renderGameModeControllerHarness({
      initialGameMode: 'humanVsBot',
      currentPly: 8,
    });
    const release = vi.spyOn(opponentEngine, 'releaseIdle');

    controller.handleUndo();

    expect(release).not.toHaveBeenCalled();
    release.mockRestore();
  });

  it('should reset mode state cleanly to analysis', () => {
    const { controller } = renderGameModeControllerHarness({ initialGameMode: 'humanVsBot' });

    controller.setGameResult({
      winner: 'bot',
      reason: 'checkmate',
      resultScore: '0-1',
      terminationCode: 'checkmate',
      totalPlies: 20,
      date: '2026.11.08',
    });

    controller.resetModeState();

    expect(controller.gameResult).toBeNull();
    expect(controller.isBotThinking).toBe(false);
    expect(controller.isGameOverModalOpen).toBe(false);
  });

  describe('Mode Switch Protection & Confirmation', () => {
    it('should switch mode immediately without confirmation when current mode is analysis', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      controller.selectMode('humanVsBot');

      expect(controller.pendingModeChange).toBeNull();
      // PGN was initialized for human-vs-bot match
      expect(lastPgnUpdated.current?.metadata.event).toBe('Partie vs Maître Zhang');
    });

    it('should intercept mode switch and set pendingModeChange when live game is in progress', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
        currentPly: 2,
      });

      expect(controller.isGameInProgress).toBe(true);

      // Attempt to switch to local human-vs-human
      controller.selectMode('humanVsHumanLocal');

      // Should not have started local human-vs-human yet
      expect(controller.pendingModeChange).toBe('humanVsHumanLocal');
      expect(lastPgnUpdated.current).toBeNull();
    });

    it('should do nothing when selecting current mode', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      controller.selectMode('humanVsBot');

      expect(controller.pendingModeChange).toBeNull();
    });

    it('should apply target mode on confirmPendingModeChange', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      controller.selectMode('humanVsHumanLocal');
      expect(controller.pendingModeChange).toBe('humanVsHumanLocal');

      controller.confirmPendingModeChange();

      expect(controller.pendingModeChange).toBeNull();
      expect(lastPgnUpdated.current?.metadata.event).toBe('Partie Locale (PvP)');
    });

    it('should discard target mode on cancelPendingModeChange', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      controller.selectMode('humanVsHumanLocal');
      expect(controller.pendingModeChange).toBe('humanVsHumanLocal');

      controller.cancelPendingModeChange();

      expect(controller.pendingModeChange).toBeNull();
      expect(lastPgnUpdated.current).toBeNull();
    });

    it('should switch immediately without confirmation when live game has already ended', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      controller.setGameResult({
        winner: 'bot',
        reason: 'checkmate',
        resultScore: '0-1',
        terminationCode: 'checkmate',
        totalPlies: 10,
        date: '2026.11.08',
      });

      expect(controller.isGameInProgress).toBe(false);

      controller.selectMode('analysis');

      expect(controller.pendingModeChange).toBeNull();
      expect(controller.gameResult).toBeNull();
    });

    it('should NOT trigger confirmation when switching mode from human-vs-bot lobby before starting the game', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      // User selects human-vs-bot (bot mode)
      controller.selectMode('humanVsBot');
      expect(controller.gameMode).toBe('humanVsBot');
      expect(controller.isSoloGameStarted).toBe(false);
      expect(controller.isGameInProgress).toBe(false);

      // User decides to switch to local human-vs-human or Analysis before starting
      controller.selectMode('humanVsHumanLocal');
      expect(controller.pendingModeChange).toBeNull();
      expect(controller.gameMode).toBe('humanVsHumanLocal');
    });

    it('should trigger confirmation modal when switching mode after human-vs-bot game has started', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      controller.selectMode('humanVsBot');
      expect(controller.isSoloGameStarted).toBe(false);

      // User starts the human-vs-bot game
      controller.startSoloGame();
      expect(controller.isSoloGameStarted).toBe(true);
      expect(controller.isGameInProgress).toBe(true);

      // User attempts to switch mode while game is running
      controller.selectMode('humanVsHumanLocal');
      expect(controller.pendingModeChange).toBe('humanVsHumanLocal');
    });

    it('should allow player to claim 60-moves draw when 120 half-moves are reached without capture', () => {
      const fen120 = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 120 61';
      const game120 = new XiangqiGame(fen120);

      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
        customGame: game120,
        currentPly: 120,
      });

      expect(controller.canClaim60MovesDraw).toBe(true);
      controller.handleClaim60MovesDraw();

      expect(controller.gameResult).not.toBeNull();
      expect(controller.gameResult?.reason).toBe('rule_60_moves');
      expect(controller.gameResult?.winner).toBe('draw');
      expect(controller.gameResult?.resultScore).toBe('1/2-1/2');
    });

    it('should have the bot auto-claim 60-moves draw when 120 half-moves are reached and bot is losing or equal', async () => {
      const fen120 = '3k5/9/9/9/9/9/9/9/9/5K3 w - - 120 61';
      const game120 = new XiangqiGame(fen120);

      const mockEval: EngineEvaluation = {
        fen: fen120,
        depth: 10,
        seldepth: 12,
        nps: 100000,
        nodes: 1000,
        timeMs: 200,
        isSearching: false,
        score: { type: 'cp', value: 50, scoreRed: 0.5, formatted: '+0.50' }, // Bot is Black, so bot is losing by -0.5 pawns (-50 cp <= 120 threshold)
        pvUci: [],
        pvMoves: [],
      };

      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
        initialHumanColor: 'red',
        customGame: game120,
        currentPly: 120,
        currentEvaluation: mockEval,
      });

      // Trigger bot move with game at 120 half-moves
      await controller.triggerBotMove(game120, []);

      expect(controller.gameResult).not.toBeNull();
      expect(controller.gameResult?.reason).toBe('rule_60_moves');
      expect(controller.gameResult?.winner).toBe('draw');
      expect(controller.gameResult?.terminationCode).toBe('draw_claim_60');
    });

    it('defensively ignores unexpected event-like arguments passed to setupSoloLobby', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      // Simulate passing a DOM / React MouseEvent to setupSoloLobby
      const unsafeInvoke = controller.setupSoloLobby as (target?: unknown) => void;
      unsafeInvoke({ type: 'click', target: {} });

      expect(controller.gameMode).toBe('humanVsBot');
      expect(controller.matchStatus).toBe('setup');
    });

    it('defensively ignores unexpected event-like arguments passed to startSoloGame', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'humanVsBot',
      });

      // Simulate passing a DOM / React MouseEvent to startSoloGame
      const unsafeInvoke = controller.startSoloGame as (side?: unknown, diff?: unknown) => void;
      unsafeInvoke({ type: 'click' }, { type: 'click' });

      expect(controller.gameMode).toBe('humanVsBot');
      expect(controller.matchStatus).toBe('playing');
      expect(controller.actualHumanColor).toBe('red');
    });
  });
});
