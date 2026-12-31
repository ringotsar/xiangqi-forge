/**
 * Handles the player's match controls: undo, restart, resignation and draws.
 *
 * @remarks
 * The controller supplies the clock and result guards and the session starters.
 * An undo must restore the clock before changing the PGN, and a restart must
 * delegate to the same setup actions as a mode switch so old bot replies are
 * invalidated. Results are written only through the game-over controller.
 *
 * @packageDocumentation
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceColor, Position } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import type { I18nContextValue } from '../i18n';
import { engineService } from '../engine/engine-service';
import { opponentEngine, opponentResourcesFrom } from '../engine/opponent-engine';
import {
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  getBotPersona,
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
  type BotPresetDifficulty,
  type GameResult,
  type PlayerSideChoice,
} from '../solo-game';
import {
  agreedDrawResult,
  claimedDrawResult,
  drawStanceFromScore,
  resignationResult,
} from '@xiangqi-forge/core/game-mode';
import {
  isLiveGame,
  isSoloMode,
  type GameMode,
  type MatchStatus,
  type SoloMode,
} from '@xiangqi-forge/core/game-mode';

interface UseMatchActionsOptions {
  gameMode: GameMode;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  latestPlyRef: MutableRefObject<number>;
  currentGame: XiangqiGame;
  currentPly: number;
  currentTurn: PieceColor;
  parsedPgn: ParsedPgn;
  isBotThinking: boolean;
  /** Pause lock (round-2 review B1): no match action runs while paused. */
  isHumanVsBotPausedRef?: MutableRefObject<boolean> | undefined;
  actualHumanColor: PieceColor;
  playerSideChoice: PlayerSideChoice;
  pickedDifficulty: BotPresetDifficulty;
  botDifficulty: BotDifficulty;
  customBotSettings: BotCustomSettings;
  checkClock: () => boolean;
  undoClockToPly: (ply: number) => boolean;
  cancelPendingBot: () => void;
  setIsBotThinking: (thinking: boolean) => void;
  clearGameOverModalTimer: () => void;
  setGameResult: (result: GameResult | null) => void;
  setIsGameOverModalOpen: (open: boolean) => void;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  setCurrentPly: Dispatch<SetStateAction<number>>;
  setSelectedSquare: (pos: Position | null) => void;
  startSoloGame: (side?: PlayerSideChoice, diff?: BotPresetDifficulty) => void;
  setupSoloLobby: (target?: SoloMode) => void;
  startHumanVsHumanLocalGame: () => void;
  setupHumanVsHumanLocalLobby: () => void;
  startBotVsBotGame: () => void;
  handleGameOver: (result: GameResult, delayMs?: number) => void;
  setDrawOfferNotification: (notification: string | null) => void;
  t: (path: string) => string;
  formatDecimal: I18nContextValue['formatDecimal'];
}

/** Match actions shared by the solo, local and analysis modes. */
export function useMatchActions({
  gameMode,
  matchStatusRef,
  gameResultRef,
  latestPlyRef,
  currentGame,
  currentPly,
  currentTurn,
  parsedPgn,
  isBotThinking,
  isHumanVsBotPausedRef,
  actualHumanColor,
  playerSideChoice,
  pickedDifficulty,
  botDifficulty,
  customBotSettings,
  checkClock,
  undoClockToPly,
  cancelPendingBot,
  setIsBotThinking,
  clearGameOverModalTimer,
  setGameResult,
  setIsGameOverModalOpen,
  setParsedPgn,
  setCurrentPly,
  setSelectedSquare,
  startSoloGame,
  setupSoloLobby,
  startHumanVsHumanLocalGame,
  setupHumanVsHumanLocalLobby,
  startBotVsBotGame,
  handleGameOver,
  setDrawOfferNotification,
  t,
  formatDecimal,
}: UseMatchActionsOptions) {
  /** Undo the appropriate ply or pair of plies, restoring the clock first. */
  const handleUndo = useCallback(() => {
    if (isHumanVsBotPausedRef?.current) return;
    if (gameMode === 'botVsBot') return;
    if (isLiveGame(gameMode)) {
      if (
        gameResultRef.current ||
        !checkClock() ||
        currentPly === 0 ||
        currentPly !== parsedPgn.mainLine.length
      )
        return;
      const targetPly =
        isSoloMode(gameMode) && !isBotThinking ? Math.max(0, currentPly - 2) : currentPly - 1;
      if (!undoClockToPly(targetPly)) return;
      latestPlyRef.current = targetPly;
    }
    if (isSoloMode(gameMode)) {
      if (isBotThinking) {
        cancelPendingBot();
        setIsBotThinking(false);
        // Undo the human move that triggered the bot search
        if (parsedPgn.mainLine.length > 0) {
          const newMainLine = parsedPgn.mainLine.slice(0, -1);
          setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
          setCurrentPly((p) => Math.max(0, p - 1));
          setSelectedSquare(null);
        }
        return;
      }

      // It is human's turn: undo both bot's last move and human's last move (2 plies)
      if (currentPly >= 2) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 2);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 2);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      } else if (currentPly === 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(0);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else if (gameMode === 'humanVsHumanLocal') {
      // local human-vs-human: undo single move
      if (currentPly >= 1) {
        const newMainLine = parsedPgn.mainLine.slice(0, currentPly - 1);
        setParsedPgn((prev) => ({ ...prev, mainLine: newMainLine }));
        setCurrentPly(currentPly - 1);
        setSelectedSquare(null);
        clearGameOverModalTimer();
        setGameResult(null);
        setIsGameOverModalOpen(false);
      }
    } else {
      setCurrentPly((p) => Math.max(0, p - 1));
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    isBotThinking,
    isHumanVsBotPausedRef,
    currentPly,
    parsedPgn.mainLine,
    checkClock,
    undoClockToPly,
    cancelPendingBot,
    clearGameOverModalTimer,
    setParsedPgn,
    setCurrentPly,
    setSelectedSquare,
    setIsBotThinking,
    setGameResult,
    setIsGameOverModalOpen,
    gameResultRef,
    latestPlyRef,
  ]);

  /** Restart the current game, or refresh its lobby before play begins. */
  const handleRestart = useCallback(() => {
    clearGameOverModalTimer();
    setIsGameOverModalOpen(false);
    if (isSoloMode(gameMode)) {
      if (matchStatusRef.current === 'setup') {
        setupSoloLobby();
      } else {
        startSoloGame(playerSideChoice, pickedDifficulty);
      }
    } else if (gameMode === 'humanVsHumanLocal') {
      if (matchStatusRef.current === 'setup') {
        setupHumanVsHumanLocalLobby();
      } else {
        startHumanVsHumanLocalGame();
      }
    } else if (gameMode === 'botVsBot') {
      startBotVsBotGame();
    } else {
      setCurrentPly(0);
      setSelectedSquare(null);
    }
  }, [
    gameMode,
    startSoloGame,
    setupSoloLobby,
    startHumanVsHumanLocalGame,
    setupHumanVsHumanLocalLobby,
    startBotVsBotGame,
    playerSideChoice,
    pickedDifficulty,
    clearGameOverModalTimer,
    setCurrentPly,
    setSelectedSquare,
    setIsGameOverModalOpen,
    matchStatusRef,
  ]);

  /** Resign a running game, unless the bot is still making its move. */
  const handleResign = useCallback(() => {
    if (isHumanVsBotPausedRef?.current) return;
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;
    handleGameOver(
      resignationResult(
        { mode: gameMode, humanColor: actualHumanColor, turn: currentTurn },
        { totalPlies: currentPly },
      ),
    );
  }, [
    gameMode,
    isBotThinking,
    isHumanVsBotPausedRef,
    actualHumanColor,
    currentTurn,
    currentPly,
    handleGameOver,
    checkClock,
    gameResultRef,
  ]);

  /** Offer a draw to the opponent or agree one between local players. */
  const handleOfferDraw = useCallback(() => {
    if (isHumanVsBotPausedRef?.current) return;
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;

    if (currentPly < 10) {
      setDrawOfferNotification(t('ui.soloGame.drawOfferTooEarly').replace('{moves}', '10'));
      setTimeout(() => setDrawOfferNotification(null), 4000);
      return;
    }

    if (gameMode === 'humanVsHumanLocal') {
      // In local human-vs-human, mutual agreement
      handleGameOver(agreedDrawResult(null, { totalPlies: currentPly }));
      return;
    }

    const persona = getBotPersona(botDifficulty, customBotSettings);
    const botName = t(`soloGame.bots.${botDifficulty}.name`);
    const thresholdCp = persona.drawAcceptanceThresholdCp ?? DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP;
    const search = getDifficultyConfig(botDifficulty, customBotSettings);

    // The bot answers with its own engine, as it does for its moves: the
    // analysis instance judges nothing here (`AGENTS.md` §5.2). It is the same
    // search the bot would run to play, so no second engine is started.
    const botColor: PieceColor = actualHumanColor === 'red' ? 'black' : 'red';
    setIsBotThinking(true);
    void opponentEngine
      .evaluate({
        fen: currentGame.getFen(),
        ...opponentResourcesFrom(engineService.getSettings()),
        nodes: search.nodes,
        depth: search.depth,
        multiPv: 1,
        level: search.skillLevel,
        movetimeMs: search.movetimeMs,
      })
      .then((scoreRed) => {
        setIsBotThinking(false);
        if (gameResultRef.current) return;
        // A cancelled request carries no judgement: the bot then plays on.
        if (scoreRed === null) return;

        // The bot accepts if it is losing or if its advantage is below or equal to its threshold.
        // It only refuses if its advantage strictly exceeds the configured threshold.
        const stance = drawStanceFromScore(scoreRed, botColor, thresholdCp);

        if (stance.accepts) {
          handleGameOver(agreedDrawResult(botName, { totalPlies: currentPly }));
        } else {
          const advantageText = formatDecimal(stance.scorePawns, {
            minDecimals: 2,
            maxDecimals: 2,
          });
          setDrawOfferNotification(
            t('ui.soloGame.drawRefused')
              .replace('{bot}', botName)
              .replace('{advantage}', advantageText),
          );
          setTimeout(() => setDrawOfferNotification(null), 4500);
        }
      });
  }, [
    gameMode,
    isBotThinking,
    isHumanVsBotPausedRef,
    currentPly,
    currentGame,
    handleGameOver,
    checkClock,
    setIsBotThinking,
    formatDecimal,
    t,
    botDifficulty,
    customBotSettings,
    actualHumanColor,
    setDrawOfferNotification,
    gameResultRef,
  ]);

  /** Claim the 60-move draw only when the current position qualifies. */
  const handleClaim60MovesDraw = useCallback(() => {
    if (isHumanVsBotPausedRef?.current) return;
    if (!isLiveGame(gameMode) || isBotThinking || gameResultRef.current || !checkClock()) return;
    if (!currentGame.canClaim60MovesDraw()) return;

    currentGame.claim60MovesDraw();
    handleGameOver(claimedDrawResult(null, { totalPlies: currentPly }));
  }, [
    gameMode,
    isBotThinking,
    isHumanVsBotPausedRef,
    checkClock,
    currentGame,
    currentPly,
    handleGameOver,
    gameResultRef,
  ]);

  return { handleUndo, handleRestart, handleResign, handleOfferDraw, handleClaim60MovesDraw };
}
