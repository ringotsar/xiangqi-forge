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
import { SetupScreen } from '../board-ui/SetupScreen';
import { CustomDifficultyModal, type PlayerSideChoice } from '../solo-game';
import type { AnalysisAid, AnalysisAidSwitches, SetupMode } from '../game-mode';
import type { AppSessions, AppWindows, SharedModalsSlot } from './app-shell-types';
import type { useSoloSuspense } from './useSoloSuspense';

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
    suspendedSolo,
    soloSaveFailed,
    setSoloSaveFailed,
    suspendCurrentSolo,
  } = solo;

  const startSetupGame = soloDraft
    ? () => {
        if (!suspendCurrentSolo()) return;
        gameModeController.setTimeControl(soloDraft.control);
        gameModeController.setPlayerSideChoice(soloDraft.side);
        gameModeController.setBotDifficulty(soloDraft.difficulty);
        gameModeController.startSoloGame(soloDraft.side, soloDraft.difficulty);
        setSoloDraft(null);
      }
    : gameModeController.gameMode === 'humanVsHumanLocal'
      ? gameModeController.startHumanVsHumanLocalGame
      : () => gameModeController.startSoloGame(gameModeController.playerSideChoice);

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
        soloSaveNotice={
          soloDraft ? (soloSaveFailed ? 'failed' : suspendedSolo ? 'replace' : 'save') : undefined
        }
        playerSide={soloDraft?.side ?? gameModeController.playerSideChoice}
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
