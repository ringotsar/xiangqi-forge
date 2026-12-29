/**
 * Setup route of the shell: the mode's setup screen and its custom-difficulty
 * window.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. A drafted solo match
 * starts from its draft (after suspending the current one); a local match
 * starts directly; a live solo game reconfigures through the same screen.
 *
 * @packageDocumentation
 */
import { parseFen } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiBoard } from '../board-ui/XiangqiBoard';
import { useBoardPieceTheme } from '../board-ui/board-theme-context';
import { SetupScreen } from './SetupScreen';
import { CustomDifficultyModal, type PlayerSideChoice } from '../solo-game';
import type { AnalysisAid, AnalysisAidSwitches, SetupMode } from '../game-mode';
import type { AppSessions, AppWindows, SharedModalsSlot } from './app-shell-types';
import type { useSoloSuspense } from './useSoloSuspense';

const INITIAL_PREVIEW_BOARD = parseFen().board;

/** Props of {@link SetupRoute}. */
export interface SetupRouteProps {
  mode: SetupMode;
  sessions: AppSessions;
  windows: AppWindows;
  solo: ReturnType<typeof useSoloSuspense>;
  onSoloSideChange: (side: PlayerSideChoice) => void;
  labAids: AnalysisAidSwitches;
  onLabAidChange: (aid: AnalysisAid, on: boolean) => void;
  sharedModals: SharedModalsSlot;
}

/** The setup screen of the active mode, with its own windows. */
export function SetupRoute({
  mode,
  sessions,
  windows,
  solo,
  onSoloSideChange,
  labAids,
  onLabAidChange,
  sharedModals,
}: SetupRouteProps) {
  const { gameModeController, engineAnalysis } = sessions;
  const {
    soloDraft,
    setSoloDraft,
    findSuspendedSolo,
    soloSaveFailed,
    setSoloSaveFailed,
    suspendCurrentSolo,
    startSoloGameWithChoice,
  } = solo;

  let startSetupGame: () => void;
  if (soloDraft) {
    startSetupGame = () => {
      if (!suspendCurrentSolo()) return;
      const suspendedPersona = gameModeController.botDifficulty;
      startSoloGameWithChoice(
        soloDraft.difficulty,
        () => {
          gameModeController.setTimeControl(soloDraft.control);
          gameModeController.setPlayerSideChoice(soloDraft.side);
          gameModeController.setBotDifficulty(soloDraft.difficulty);
          gameModeController.startSoloGame(soloDraft.side, soloDraft.difficulty);
          setSoloDraft(null);
        },
        suspendedPersona !== 'custom' ? suspendedPersona : undefined,
      );
    };
  } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
    startSetupGame = gameModeController.startHumanVsHumanLocalGame;
  } else {
    startSetupGame = () =>
      startSoloGameWithChoice(gameModeController.botDifficulty, () =>
        gameModeController.startSoloGame(gameModeController.playerSideChoice),
      );
  }

  let soloSaveNotice: 'save' | 'replace' | 'failed' | undefined;
  if (soloDraft) {
    if (soloSaveFailed) {
      soloSaveNotice = 'failed';
    } else if (findSuspendedSolo(soloDraft.difficulty)) {
      soloSaveNotice = 'replace';
    } else {
      soloSaveNotice = 'save';
    }
  }

  const { styleMode, currentBoardTheme, currentPieceTheme, showCoordinates } = useBoardPieceTheme();
  const activeSide = soloDraft?.side ?? gameModeController.playerSideChoice;
  const boardPreview =
    mode === 'humanVsBot' ? (
      <XiangqiBoard
        board={INITIAL_PREVIEW_BOARD}
        isFlipped={activeSide === 'black'}
        styleMode={styleMode}
        boardTheme={currentBoardTheme}
        pieceTheme={currentPieceTheme}
        showCoordinates={showCoordinates}
        showCapturedPieces={false}
        animated={false}
      />
    ) : undefined;

  return (
    <>
      <SetupScreen
        mode={mode}
        onGoHome={() => {
          if (soloDraft) {
            setSoloDraft(null);
            setSoloSaveFailed(false);
          } else gameModeController.requestGoHome();
        }}
        draftingSolo={soloDraft !== null}
        {...(soloSaveNotice !== undefined ? { soloSaveNotice } : {})}
        playerSide={activeSide}
        onSideChange={soloDraft ? (side) => setSoloDraft({ ...soloDraft, side }) : onSoloSideChange}
        difficulty={soloDraft?.difficulty ?? gameModeController.botDifficulty}
        onDifficultyChange={
          soloDraft
            ? (difficulty) => setSoloDraft({ ...soloDraft, difficulty })
            : gameModeController.setBotDifficulty
        }
        customSettings={gameModeController.customBotSettings}
        onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
        soloPaceMs={gameModeController.soloResponsePaceMs}
        onSoloPaceChange={gameModeController.setSoloResponsePaceMs}
        timeControl={soloDraft?.control ?? gameModeController.timeControl}
        onTimeControlChange={
          soloDraft
            ? (control) => setSoloDraft({ ...soloDraft, control })
            : gameModeController.setTimeControl
        }
        engineMode={engineAnalysis.engineSettings.engineMode}
        onOpenAnalysisSettings={() => windows.setIsGeneralSettingsOpen(true)}
        labAids={labAids}
        onLabAidChange={onLabAidChange}
        isFallbackActive={engineAnalysis.isFallbackActive}
        onStartGame={startSetupGame}
        onStartSimulation={gameModeController.startBotVsBotGame}
        {...(boardPreview !== undefined ? { boardPreview } : {})}
      />
      <CustomDifficultyModal
        isOpen={gameModeController.isCustomDifficultyModalOpen}
        onClose={() => gameModeController.setIsCustomDifficultyModalOpen(false)}
        currentSettings={gameModeController.customBotSettings}
        onSave={gameModeController.setCustomBotSettings}
      />
      {sharedModals}
    </>
  );
}
