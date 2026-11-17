/**
 * Finalizes a match result and manages the delayed Game Over modal.
 *
 * @remarks
 * The result ref updates synchronously so simultaneous timeout and move-ending
 * callbacks cannot both settle a game. The caller supplies clock and bot
 * cancellation to keep their scheduling separate from result presentation.
 *
 * @packageDocumentation
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import type { Position } from '../xiangqi-core/types';
import type { ParsedPgn } from '../pgn-parser/types';
import { GAME_OVER_MODAL_DELAY_MS } from '../solo-game/constants';
import type { GameResult } from '../solo-game/types';
import { audioService } from '../audio';
import type { MatchStatus } from './types';

interface UseGameOverControllerOptions {
  matchStatusRef: MutableRefObject<MatchStatus>;
  setMatchStatus: (status: MatchStatus) => void;
  stopClock: () => void;
  cancelPendingBot: () => void;
  setIsBotThinking: (thinking: boolean) => void;
  setSelectedSquare: (pos: Position | null) => void;
  setIsPlaying: (playing: boolean) => void;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
}

/** Owns the result guard, PGN headers and cancellable modal timer. */
export function useGameOverController({
  matchStatusRef,
  setMatchStatus,
  stopClock,
  cancelPendingBot,
  setIsBotThinking,
  setSelectedSquare,
  setIsPlaying,
  setParsedPgn,
}: UseGameOverControllerOptions) {
  const [isGameOverModalOpen, setIsGameOverModalOpen] = useState<boolean>(false);
  const [gameResult, setGameResultState] = useState<GameResult | null>(null);
  const gameResultRef = useRef<GameResult | null>(null);

  const setGameResult = useCallback((result: GameResult | null) => {
    gameResultRef.current = result;
    setGameResultState(result);
  }, []);

  // Timer ref for configurable delay before displaying Game Over modal (default: 3 seconds)
  const gameOverModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearGameOverModalTimer = useCallback(() => {
    if (gameOverModalTimerRef.current) {
      clearTimeout(gameOverModalTimerRef.current);
      gameOverModalTimerRef.current = null;
    }
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      clearGameOverModalTimer();
    };
  }, [clearGameOverModalTimer]);

  const handleGameOver = useCallback(
    (result: GameResult, delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
      if (gameResultRef.current) return;
      setMatchStatus('ended');
      matchStatusRef.current = 'ended';
      stopClock();
      cancelPendingBot();
      setIsBotThinking(false);
      setSelectedSquare(null);
      setIsPlaying(false);
      clearGameOverModalTimer();
      setGameResult(result);
      setParsedPgn((prev) => ({
        ...prev,
        headers: {
          ...prev.headers,
          Result: result.resultScore,
          Termination: result.terminationCode,
        },
        metadata: {
          ...prev.metadata,
          result: result.resultScore,
        },
      }));

      // Auditory cue for game conclusion (victory / defeat)
      if (result.winner === 'human') {
        setTimeout(() => audioService.play('victory'), 250);
      } else if (result.winner === 'bot') {
        setTimeout(() => audioService.play('defeat'), 250);
      } else if (result.reason === 'checkmate') {
        // local human-vs-human match checkmate finish
        setTimeout(() => audioService.play('victory'), 250);
      }

      if (delayMs <= 0) {
        setIsGameOverModalOpen(true);
      } else {
        gameOverModalTimerRef.current = setTimeout(() => {
          setIsGameOverModalOpen(true);
        }, delayMs);
      }
    },
    [
      clearGameOverModalTimer,
      setParsedPgn,
      stopClock,
      cancelPendingBot,
      setSelectedSquare,
      setIsPlaying,
      setGameResult,
      setMatchStatus,
      matchStatusRef,
      setIsBotThinking,
    ],
  );

  return {
    isGameOverModalOpen,
    setIsGameOverModalOpen,
    gameResult,
    gameResultRef,
    setGameResult,
    clearGameOverModalTimer,
    handleGameOver,
  };
}
