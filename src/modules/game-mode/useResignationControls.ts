/**
 * Resignation of the game-mode controller: offer, confirmation and cancellation.
 *
 * @remarks
 * Extracted from `useGameModeController`. Resigning is irreversible and
 * reachable from three surfaces (desktop panel, mobile action bar, local
 * panel): the rule lives here, once, and the confirmation keeps the clock
 * running — a question must not buy thinking time.
 *
 * @packageDocumentation
 */
import { useCallback, useEffect, useState } from 'react';
import { isSoloMode, type GameMode, type MatchStatus } from '@xiangqi-forge/core/game-mode';

/** Session state the resignation rules read. */
export interface ResignationControlsOptions {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  isBotThinking: boolean;
  totalPlies: number;
  /** Pause lock (round-2 review B1): resignation is not offered while paused. */
  isHumanVsBotPaused?: boolean | undefined;
  handleResign: () => void;
}

/** The resignation offer, its confirmation state and its three controls. */
export function useResignationControls(options: ResignationControlsOptions): {
  canResign: boolean;
  pendingResign: boolean;
  requestResign: () => void;
  confirmResign: () => void;
  cancelResign: () => void;
} {
  const { gameMode, matchStatus, isBotThinking, totalPlies, isHumanVsBotPaused, handleResign } =
    options;

  // Resignation is irreversible and reachable from three surfaces (desktop
  // panel, mobile action bar, local panel): the rule lives here, once, and the
  // confirmation keeps the clock running — a question must not buy thinking time.
  const [pendingResign, setPendingResign] = useState<boolean>(false);

  /** Resigning is offered on the player's turn of a started match. */
  const canResign =
    !isHumanVsBotPaused &&
    matchStatus === 'playing' &&
    !isBotThinking &&
    (gameMode === 'humanVsHumanLocal' || (isSoloMode(gameMode) && totalPlies > 0));

  const requestResign = useCallback(() => {
    if (!canResign) return;
    setPendingResign(true);
  }, [canResign]);

  const cancelResign = useCallback(() => setPendingResign(false), []);

  const confirmResign = useCallback(() => {
    setPendingResign(false);
    handleResign();
  }, [handleResign]);

  // A match that ends (timeout, capture, mode change) cannot still be resigned.
  useEffect(() => {
    if (pendingResign && !canResign) setPendingResign(false);
  }, [pendingResign, canResign]);

  return { canResign, pendingResign, requestResign, confirmResign, cancelResign };
}
