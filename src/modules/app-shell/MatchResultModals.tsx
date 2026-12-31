/**
 * Match result and confirmation windows: game over, review summary, custom
 * difficulty, resignation and interrupted match.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. The controller owns the
 * rules these windows confirm (resignation, mode change, game over); the
 * component only wires the buttons to it.
 *
 * @packageDocumentation
 */
import { GameOverModal, CustomDifficultyModal } from '../solo-game';
import { GameReviewModal } from '../game-review';
import { ResignConfirmModal, InterruptGameModal, usePlayerDisplay } from '../game-mode';
import type { AppSessions, SharedModalsSlot } from './app-shell-types';
import type { useHumanVsBotSuspense } from './useHumanVsBotSuspense';
import { MIN_PLIES_TO_SAVE } from './useHumanVsBotSuspense';
import { MAX_SUSPENDED_PLIES } from '@xiangqi-forge/core/game-mode';

type PlayerDisplay = ReturnType<typeof usePlayerDisplay>;

/** Props of {@link MatchResultModals}. */
export interface MatchResultModalsProps {
  sessions: AppSessions;
  humanVsBotSuspense: ReturnType<typeof useHumanVsBotSuspense>;
  player: PlayerDisplay;
  isSolo: boolean;
  currentPgnText: string;
  onDownloadPgn: () => void;
  sharedModals: SharedModalsSlot;
}

/** The game-over, review and confirmation windows of the board route. */
export function MatchResultModals({
  sessions,
  humanVsBotSuspense,
  player,
  isSolo,
  currentPgnText,
  onDownloadPgn,
  sharedModals,
}: MatchResultModalsProps) {
  const { gameSession, gameModeController, gameReviewSession } = sessions;
  const {
    willPrepareHumanVsBot,
    willSuspendHumanVsBot,
    humanVsBotSaveFailed,
    findSuspendedHumanVsBot,
    setHumanVsBotSaveFailed,
    confirmMatchTransition,
  } = humanVsBotSuspense;
  const botDifficulty = gameModeController.botDifficulty;
  const hasSuspendedForBot =
    botDifficulty !== 'custom' && findSuspendedHumanVsBot(botDifficulty) !== null;
  // The interrupt notice promises a save only when the live game is in the
  // savable range (see SetupRoute); outside it, suspension writes nothing.
  const liveSavable =
    gameModeController.totalPlies >= MIN_PLIES_TO_SAVE &&
    gameModeController.totalPlies <= MAX_SUSPENDED_PLIES;
  return (
    <>
      {/* Game Over Modal with direct PGN download */}
      {gameModeController.gameResult && (
        <GameOverModal
          isOpen={gameModeController.isGameOverModalOpen}
          onClose={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
          }}
          result={gameModeController.gameResult}
          pgnText={currentPgnText}
          onRestart={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
            if (isSolo) {
              gameModeController.startSoloGame(gameModeController.playerSideChoice);
            } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
              gameModeController.startHumanVsHumanLocalGame();
            } else if (gameModeController.gameMode === 'botVsBot') {
              gameModeController.startBotVsBotGame();
            }
          }}
          onAnalyze={() => {
            gameModeController.clearGameOverModalTimer();
            gameModeController.setIsGameOverModalOpen(false);
            gameModeController.resetModeState();
          }}
          onStartGameReview={gameReviewSession.startGameReview}
        />
      )}

      {/* Game Review Summary Modal */}
      {gameReviewSession.gameReviewData && (
        <GameReviewModal
          isOpen={gameReviewSession.isGameReviewModalOpen}
          onClose={() => gameReviewSession.setIsGameReviewModalOpen(false)}
          review={gameReviewSession.gameReviewData}
          redName={player.redDisplayName}
          blackName={player.blackDisplayName}
          onSelectPly={(ply) => {
            gameSession.goToPly(ply);
            gameReviewSession.setIsGameReviewModalOpen(false);
          }}
          onEnterFreeAnalysis={() => {
            gameReviewSession.setIsGameReviewModalOpen(false);
            gameReviewSession.setIsGameReviewBannerVisible(true);
          }}
          onRestart={() => {
            gameReviewSession.setIsGameReviewModalOpen(false);
            gameModeController.startSoloGame(gameModeController.playerSideChoice);
          }}
          onDownloadPgn={onDownloadPgn}
        />
      )}

      {/* Custom Difficulty Modal */}
      <CustomDifficultyModal
        isOpen={gameModeController.isCustomDifficultyModalOpen}
        onClose={() => gameModeController.setIsCustomDifficultyModalOpen(false)}
        currentSettings={gameModeController.customBotSettings}
        onSave={(newSettings) => {
          gameModeController.setCustomBotSettings(newSettings);
        }}
      />

      {sharedModals}

      {/* Resignation Confirmation Modal, shared by the desktop panel, the mobile bar and the local panel */}
      <ResignConfirmModal
        isOpen={gameModeController.pendingResign}
        onConfirm={gameModeController.confirmResign}
        onCancel={gameModeController.cancelResign}
      />

      {/* Interrupt Game Confirmation Modal when switching mode or returning home during live play */}
      <InterruptGameModal
        isOpen={gameModeController.pendingModeChange !== null}
        currentMode={gameModeController.gameMode}
        targetMode={gameModeController.pendingModeChange}
        draftingHumanVsBot={willPrepareHumanVsBot}
        humanVsBotSave={
          willSuspendHumanVsBot
            ? humanVsBotSaveFailed
              ? 'failed'
              : liveSavable
                ? hasSuspendedForBot
                  ? 'replace'
                  : 'save'
                : undefined
            : undefined
        }
        onConfirm={confirmMatchTransition}
        onCancel={() => {
          setHumanVsBotSaveFailed(false);
          gameModeController.cancelPendingModeChange();
        }}
      />
    </>
  );
}
