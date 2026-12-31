/**
 * Derived play/undo/draw/resign model shared by the three board surfaces.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10). One command list for the three surfaces
 * (desktop toolbar, desktop strip, mobile bar): each lays it out its own way,
 * none re-derives when a command exists. A live simulation is "playing" while
 * it runs; once it ends, the same controls replay its moves instead of
 * resuming a finished match.
 *
 * @packageDocumentation
 */
import { boardCommandsFor, isBoardCommandEnabled } from '../board-ui/board-commands';
import type { AnalysisAidSwitches } from '../game-mode';
import type { AppSessions } from './app-shell-types';

/** Inputs of {@link useBoardCommandModel}. */
export interface BoardCommandModelInput extends AppSessions {
  isSolo: boolean;
  labAids: AnalysisAidSwitches;
}

/** The play flags and the shared command list of the board surfaces. */
export function useBoardCommandModel({
  gameSession,
  gameModeController,
  gameReviewSession,
  isSolo,
  labAids,
}: BoardCommandModelInput): {
  isSimulationRunning: boolean;
  isPlaying: boolean;
  togglePlay: () => void;
  canUndo: boolean;
  canOfferDraw: boolean;
  canClaim60: boolean;
  canResign: boolean;
  requestResign: () => void;
  boardCommands: ReturnType<typeof boardCommandsFor>;
  canFlipBoard: boolean;
  activeLabAidCount: number;
} {
  const isSimulationRunning =
    gameModeController.gameMode === 'botVsBot' && gameModeController.matchStatus === 'playing';
  const isPlaying = isSimulationRunning
    ? !gameModeController.isBotVsBotPaused
    : gameSession.isPlaying;
  // Pause / resume belongs to the simulation only while it runs.
  const togglePlay = isSimulationRunning
    ? gameModeController.toggleBotVsBotPause
    : gameSession.togglePlay;
  const isHumanVsBotPaused = gameModeController.isHumanVsBotPaused;
  const canUndo =
    !isHumanVsBotPaused &&
    gameSession.currentPly > 0 &&
    (!isSolo || Math.max(0, gameSession.currentPly - 2) >= gameModeController.resumePly) &&
    gameSession.currentPly === gameSession.totalPlies &&
    !gameModeController.isBotThinking &&
    gameModeController.gameMode !== 'botVsBot' &&
    gameModeController.gameResult === null;
  const canOfferDraw =
    !isHumanVsBotPaused &&
    gameModeController.matchStatus === 'playing' &&
    (gameModeController.gameMode === 'humanVsHumanLocal' || gameSession.totalPlies > 0) &&
    !gameModeController.isBotThinking;
  const canClaim60 = !isHumanVsBotPaused && gameModeController.canClaim60MovesDraw;
  // The controller owns the rule and the confirmation, so all three surfaces share it.
  // While paused, resigning is inert like every other match action (PMB-06).
  const canResign = !isHumanVsBotPaused && gameModeController.canResign;
  // Leaving saves a resumable snapshot, which only the preset personas cover (PMB-07).
  // While paused the bar's leave is locked like the other match actions; quitting
  // then goes through the pause dialog's own button, which keeps saving the frozen snapshot.
  const canLeave =
    !isHumanVsBotPaused &&
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.botDifficulty !== 'custom';
  const requestResign = gameModeController.requestResign;
  const boardCommands = boardCommandsFor({
    mode: gameModeController.gameMode,
    matchStatus: gameModeController.matchStatus,
    currentPly: gameSession.currentPly,
    totalPlies: gameSession.totalPlies,
    canUndo,
    canOfferDraw,
    canClaimDraw60: canClaim60,
    canResign,
    isReviewLoading: gameReviewSession.isReviewLoading,
    isHumanVsBotPaused,
    canLeave,
  });
  const canFlipBoard = isBoardCommandEnabled(boardCommands, 'flip');
  const activeLabAidCount = Object.values(labAids).filter(Boolean).length;

  return {
    isSimulationRunning,
    isPlaying,
    togglePlay,
    canUndo,
    canOfferDraw,
    canClaim60,
    canResign,
    requestResign,
    boardCommands,
    canFlipBoard,
    activeLabAidCount,
  };
}
