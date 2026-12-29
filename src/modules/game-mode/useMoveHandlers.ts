/**
 * Board input of the game-mode controller: click-to-move and drag-and-drop.
 *
 * @remarks
 * Extracted from `useGameModeController`, which passes its session state and
 * callbacks in; the permission rules (lobby, bot thinking, turn, clock) and the
 * move recording are unchanged. What a move means is still decided by the pure
 * `game-flow.ts` rules this hook calls.
 *
 * @packageDocumentation
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { XiangqiGame, Position, PieceColor, Move } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { outcomeAfterMove, recordMove } from '@xiangqi-forge/core/game-mode';
import {
  isLiveGame,
  isHumanTurnInMode,
  isSoloMode,
  type GameMode,
  type MatchStatus,
} from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '../solo-game';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { useGameClock } from '../time-control/useGameClock';

type ClockControls = ReturnType<typeof useGameClock>;

/** Session state and callbacks the move handlers read and drive. */
export interface MoveHandlersOptions {
  currentGame: XiangqiGame;
  currentPly: number;
  currentTurn: PieceColor;
  parsedPgn: ParsedPgn;
  gameMode: GameMode;
  matchStatusRef: MutableRefObject<MatchStatus>;
  /** Synchronous humanVsBot-pause flag (PMB-06): the board is inert while paused. */
  isHumanVsBotPausedRef: MutableRefObject<boolean>;
  gameResultRef: MutableRefObject<GameResult | null>;
  timeControlRef: MutableRefObject<TimeControl>;
  latestPlyRef: MutableRefObject<number>;
  actualHumanColor: PieceColor;
  isBotThinking: boolean;
  selectedSquare: Position | null;
  setSelectedSquare: (pos: Position | null) => void;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  setCurrentPly: Dispatch<SetStateAction<number>>;
  setMatchStatus: Dispatch<SetStateAction<MatchStatus>>;
  startClock: ClockControls['start'];
  completeClockMove: ClockControls['completeMove'];
  checkClock: ClockControls['refresh'];
  handleGameOver: (result: GameResult, delayMs?: number) => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
}

/** The three board inputs: shared execution, click handling and drop handling. */
export function useMoveHandlers(options: MoveHandlersOptions): {
  executeMove: (from: Position, to: Position, moveRes: Move) => void;
  handleSquareClick: (pos: Position) => void;
  handlePieceDrop: (from: Position, to: Position) => void;
} {
  const {
    currentGame,
    currentPly,
    currentTurn,
    parsedPgn,
    gameMode,
    matchStatusRef,
    isHumanVsBotPausedRef,
    gameResultRef,
    timeControlRef,
    latestPlyRef,
    actualHumanColor,
    isBotThinking,
    selectedSquare,
    setSelectedSquare,
    setParsedPgn,
    setCurrentPly,
    setMatchStatus,
    startClock,
    completeClockMove,
    checkClock,
    handleGameOver,
    triggerBotMove,
  } = options;

  /**
   * Core move execution logic shared by click-to-move and drag-and-drop
   */
  const executeMove = useCallback(
    (from: Position, to: Position, moveRes: Move) => {
      if (isLiveGame(gameMode)) {
        if (gameMode === 'humanVsHumanLocal' && matchStatusRef.current === 'setup') {
          setMatchStatus('playing');
          matchStatusRef.current = 'playing';
          startClock(timeControlRef.current);
        }
        if (
          gameResultRef.current ||
          currentPly !== parsedPgn.mainLine.length ||
          !completeClockMove(currentTurn)
        )
          return;
      }
      const nextGame = currentGame.clone();
      nextGame.makeMove(from, to);

      const plyAfter = currentPly + 1;
      latestPlyRef.current = plyAfter;
      // Playing from an earlier position replaces the moves that followed it.
      const { mainLine: newMainLine } = recordMove(parsedPgn.mainLine.slice(0, currentPly), {
        move: moveRes,
        uci: moveRes.uci,
        turn: currentTurn,
        author: 'human',
      });
      setParsedPgn({
        ...parsedPgn,
        mainLine: newMainLine,
      });
      setCurrentPly(plyAfter);
      setSelectedSquare(null);

      // A move that ends the game is only a game result where a game is being played.
      const outcome = outcomeAfterMove(nextGame, {
        mode: gameMode,
        mover: currentTurn,
        author: 'human',
        humanColor: actualHumanColor,
        totalPlies: plyAfter,
      });
      if (outcome) {
        if (isLiveGame(gameMode)) handleGameOver(outcome);
        return;
      }

      // Against the bot, its answer is asked for at once.
      if (isSoloMode(gameMode)) {
        void triggerBotMove(nextGame, newMainLine);
      }
    },
    [
      currentGame,
      currentPly,
      currentTurn,
      parsedPgn,
      completeClockMove,
      startClock,
      gameMode,
      gameResultRef,
      matchStatusRef,
      timeControlRef,
      latestPlyRef,
      actualHumanColor,
      handleGameOver,
      triggerBotMove,
      setMatchStatus,
      setParsedPgn,
      setCurrentPly,
      setSelectedSquare,
    ],
  );

  /**
   * Board click handling: interactive moves or square inspection
   */
  const handleSquareClick = useCallback(
    (pos: Position) => {
      // A paused humanVsBot match is inert at the board, pointer and controller alike (PMB-06).
      if (isHumanVsBotPausedRef.current) {
        return;
      }

      // In the lobby of a solo game, before it starts, no moves are allowed
      if (isSoloMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      // In Live modes (human-vs-bot, local human-vs-human, bot-vs-bot), control move permissions
      if (isLiveGame(gameMode)) {
        if (
          isBotThinking ||
          gameResultRef.current !== null ||
          currentPly !== parsedPgn.mainLine.length ||
          !checkClock()
        ) {
          return;
        }
        if (!isHumanTurnInMode(gameMode, currentTurn, actualHumanColor)) {
          return;
        }
      }

      const piece = currentGame.getBoard()[pos.row]?.[pos.col];

      if (!selectedSquare) {
        if (piece && piece.color === currentTurn) {
          setSelectedSquare(pos);
        }
        return;
      }

      // Try making a move from selectedSquare to pos
      const moveRes = currentGame.clone().makeMove(selectedSquare, pos);
      if (moveRes) {
        const fromPiece = currentGame.getBoard()[selectedSquare.row]?.[selectedSquare.col];
        if (fromPiece) {
          executeMove(selectedSquare, pos, moveRes);
          return;
        }
      }

      // If clicked on another piece of own color, switch selection
      if (piece && piece.color === currentTurn) {
        setSelectedSquare(pos);
      } else {
        setSelectedSquare(null);
      }
    },
    [
      gameMode,
      isBotThinking,
      gameResultRef,
      matchStatusRef,
      isHumanVsBotPausedRef,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      selectedSquare,
      executeMove,
      setSelectedSquare,
    ],
  );

  /**
   * Board drag-and-drop piece drop handling with magnetic snapping support
   */
  const handlePieceDrop = useCallback(
    (from: Position, to: Position) => {
      // A paused humanVsBot match is inert at the board, pointer and controller alike (PMB-06).
      if (isHumanVsBotPausedRef.current) {
        return;
      }

      // If dropped on same square, delegate to click on that square
      if (from.col === to.col && from.row === to.row) {
        handleSquareClick(from);
        return;
      }

      // In the lobby of a solo game, before it starts, no moves are allowed
      if (isSoloMode(gameMode) && matchStatusRef.current === 'setup') {
        return;
      }

      if (isLiveGame(gameMode)) {
        if (
          isBotThinking ||
          gameResultRef.current !== null ||
          currentPly !== parsedPgn.mainLine.length ||
          !checkClock()
        ) {
          return;
        }
        if (!isHumanTurnInMode(gameMode, currentTurn, actualHumanColor)) {
          return;
        }
      }

      const piece = currentGame.getBoard()[from.row]?.[from.col];
      if (!piece || piece.color !== currentTurn) {
        return;
      }

      const moveRes = currentGame.clone().makeMove(from, to);
      if (moveRes) {
        executeMove(from, to, moveRes);
      } else {
        setSelectedSquare(from);
      }
    },
    [
      gameMode,
      isBotThinking,
      gameResultRef,
      matchStatusRef,
      isHumanVsBotPausedRef,
      currentPly,
      parsedPgn.mainLine.length,
      checkClock,
      currentTurn,
      actualHumanColor,
      currentGame,
      executeMove,
      handleSquareClick,
      setSelectedSquare,
    ],
  );

  return { executeMove, handleSquareClick, handlePieceDrop };
}
