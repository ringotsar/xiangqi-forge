import { describe, it, expect } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { useXiangqiGameSession } from '../modules/xiangqi-core/useXiangqiGameSession';
import { useGameModeController, type GameModeController } from '../modules/game-mode/useGameModeController';
import type { GameMode } from '../modules/game-mode/types';
import type { ParsedPgn } from '../modules/pgn-parser/types';

describe('useGameModeController Hook', () => {
  interface HarnessResult {
    controller: GameModeController;
    flippedStates: boolean[];
    resetAuxiliaryCalls: { count: number };
    lastPgnUpdated: { current: ParsedPgn | null };
    lastPlyUpdated: { current: number | null };
  }

  const renderGameModeControllerHarness = (options?: {
    initialGameMode?: GameMode;
    currentPly?: number;
  }): HarnessResult => {
    let capturedController: GameModeController | null = null;
    const flippedStates: boolean[] = [];
    const resetAuxiliaryCalls = { count: 0 };
    const lastPgnUpdated: { current: ParsedPgn | null } = { current: null };
    const lastPlyUpdated: { current: number | null } = { current: null };

    const TestHarness: React.FC = () => {
      const session = useXiangqiGameSession();
      const controller = useGameModeController({
        currentGame: session.currentGame,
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
        currentEvaluation: null,
        initialGameMode: options?.initialGameMode,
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
    };
  };

  it('should initialize in analysis mode by default with standard difficulty', () => {
    const { controller } = renderGameModeControllerHarness();

    expect(controller.gameMode).toBe('analysis');
    expect(controller.isPlayVsAiMode).toBe(false);
    expect(controller.aiDifficulty).toBe('medium');
    expect(controller.playerSideChoice).toBe('red');
    expect(controller.actualHumanColor).toBe('red');
    expect(controller.isAiThinking).toBe(false);
    expect(controller.aiGameResult).toBeNull();
    expect(controller.isGameOverModalOpen).toBe(false);
  });

  it('should configure PvP match properly on startPvpGame', () => {
    const { controller, resetAuxiliaryCalls, flippedStates, lastPgnUpdated, lastPlyUpdated } =
      renderGameModeControllerHarness();

    controller.startPvpGame();

    expect(resetAuxiliaryCalls.count).toBe(1);
    expect(flippedStates).toContain(false);
    expect(lastPgnUpdated.current?.metadata.event).toBe('Partie Locale (PvP)');
    expect(lastPgnUpdated.current?.metadata.red).toBe('Joueur 1 (Rouge)');
    expect(lastPgnUpdated.current?.metadata.black).toBe('Joueur 2 (Noir)');
    expect(lastPlyUpdated.current).toBe(0);
  });

  it('should configure PvE match properly on startAiGame with Black side', () => {
    const { controller, flippedStates, lastPgnUpdated, lastPlyUpdated } =
      renderGameModeControllerHarness();

    controller.startAiGame('black', 'hard');

    expect(flippedStates).toContain(true); // Flipped board for black side
    expect(lastPgnUpdated.current?.metadata.event).toBe('Partie vs Fairy-Stockfish');
    expect(lastPgnUpdated.current?.metadata.black).toBe('Joueur Humain');
    expect(lastPgnUpdated.current?.metadata.red).toBe('Fairy-Stockfish 14 (Robot)');
    expect(lastPlyUpdated.current).toBe(0);
  });

  it('should reject early draw offer when currentPly < 10 in live game', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'pve',
      currentPly: 4,
    });

    controller.handleOfferDraw();

    // No game over should be triggered
    expect(lastPgnUpdated.current).toBeNull();
  });

  it('should accept mutual draw in PvP mode when currentPly >= 10', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'pvp',
      currentPly: 12,
    });

    controller.handleOfferDraw();

    expect(lastPgnUpdated.current?.metadata.result).toBe('1/2-1/2');
  });

  it('should handle resignation cleanly in PvE mode', () => {
    const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
      initialGameMode: 'pve',
      currentPly: 8,
    });

    controller.handleResign();

    expect(lastPgnUpdated.current?.metadata.result).toBe('0-1');
  });

  it('should reset mode state cleanly to analysis', () => {
    const { controller } = renderGameModeControllerHarness({ initialGameMode: 'pve' });

    controller.setAiGameResult({
      winner: 'ai',
      reason: 'checkmate',
      resultScore: '0-1',
      details: 'Mat',
      totalPlies: 20,
      date: '2026.11.08',
    });

    controller.resetModeState();

    expect(controller.aiGameResult).toBeNull();
    expect(controller.isAiThinking).toBe(false);
    expect(controller.isGameOverModalOpen).toBe(false);
  });

  describe('Mode Switch Protection & Confirmation', () => {
    it('should switch mode immediately without confirmation when current mode is analysis', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      controller.selectMode('pve');

      expect(controller.pendingModeChange).toBeNull();
      // PGN was initialized for PvE match
      expect(lastPgnUpdated.current?.metadata.event).toBe('Partie vs Fairy-Stockfish');
    });

    it('should intercept mode switch and set pendingModeChange when live game is in progress', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'pve',
        currentPly: 2,
      });

      expect(controller.isGameInProgress).toBe(true);

      // Attempt to switch to PvP
      controller.selectMode('pvp');

      // Should not have started PvP yet
      expect(controller.pendingModeChange).toBe('pvp');
      expect(lastPgnUpdated.current).toBeNull();
    });

    it('should do nothing when selecting current mode', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'pve',
      });

      controller.selectMode('pve');

      expect(controller.pendingModeChange).toBeNull();
    });

    it('should apply target mode on confirmPendingModeChange', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'pve',
      });

      controller.selectMode('pvp');
      expect(controller.pendingModeChange).toBe('pvp');

      controller.confirmPendingModeChange();

      expect(controller.pendingModeChange).toBeNull();
      expect(lastPgnUpdated.current?.metadata.event).toBe('Partie Locale (PvP)');
    });

    it('should discard target mode on cancelPendingModeChange', () => {
      const { controller, lastPgnUpdated } = renderGameModeControllerHarness({
        initialGameMode: 'pve',
      });

      controller.selectMode('pvp');
      expect(controller.pendingModeChange).toBe('pvp');

      controller.cancelPendingModeChange();

      expect(controller.pendingModeChange).toBeNull();
      expect(lastPgnUpdated.current).toBeNull();
    });

    it('should switch immediately without confirmation when live game has already ended', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'pve',
      });

      controller.setAiGameResult({
        winner: 'ai',
        reason: 'checkmate',
        resultScore: '0-1',
        details: 'Mat',
        totalPlies: 10,
        date: '2026.11.08',
      });

      expect(controller.isGameInProgress).toBe(false);

      controller.selectMode('analysis');

      expect(controller.pendingModeChange).toBeNull();
      expect(controller.aiGameResult).toBeNull();
    });

    it('should NOT trigger confirmation when switching mode from PvE lobby before starting the game', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      // User selects PvE (bot mode)
      controller.selectMode('pve');
      expect(controller.gameMode).toBe('pve');
      expect(controller.isAiGameStarted).toBe(false);
      expect(controller.isGameInProgress).toBe(false);

      // User decides to switch to PvP or Analysis before starting
      controller.selectMode('pvp');
      expect(controller.pendingModeChange).toBeNull();
      expect(controller.gameMode).toBe('pvp');
    });

    it('should trigger confirmation modal when switching mode after PvE game has started', () => {
      const { controller } = renderGameModeControllerHarness({
        initialGameMode: 'analysis',
      });

      controller.selectMode('pve');
      expect(controller.isAiGameStarted).toBe(false);

      // User starts the PvE game
      controller.startAiGame();
      expect(controller.isAiGameStarted).toBe(true);
      expect(controller.isGameInProgress).toBe(true);

      // User attempts to switch mode while game is running
      controller.selectMode('pvp');
      expect(controller.pendingModeChange).toBe('pvp');
    });
  });
});
