/**
 * Setup route of the shell: the mode's setup screen and its custom-difficulty
 * window.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. A drafted humanVsBotSuspense match
 * starts from its draft (after suspending the current one); a local match
 * starts directly; a live humanVsBot game reconfigures through the same screen.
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
import type { useHumanVsBotSuspense } from './useHumanVsBotSuspense';

const INITIAL_PREVIEW_BOARD = parseFen().board;

/** Props of {@link SetupRoute}. */
export interface SetupRouteProps {
  mode: SetupMode;
  sessions: AppSessions;
  windows: AppWindows;
  humanVsBotSuspense: ReturnType<typeof useHumanVsBotSuspense>;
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
  humanVsBotSuspense,
  onSoloSideChange,
  labAids,
  onLabAidChange,
  sharedModals,
}: SetupRouteProps) {
  const { gameModeController, engineAnalysis } = sessions;
  const {
    humanVsBotDraft,
    setHumanVsBotDraft,
    findSuspendedHumanVsBot,
    suspendedHumanVsBotMatches,
    humanVsBotSaveFailed,
    setHumanVsBotSaveFailed,
    suspendCurrentHumanVsBot,
    startHumanVsBotGameWithChoice,
  } = humanVsBotSuspense;

  let startSetupGame: () => void;
  if (humanVsBotDraft) {
    startSetupGame = () => {
      if (!suspendCurrentHumanVsBot()) return;
      const suspendedPersona = gameModeController.botDifficulty;
      startHumanVsBotGameWithChoice(
        humanVsBotDraft.difficulty,
        () => {
          gameModeController.setTimeControl(humanVsBotDraft.control);
          gameModeController.setPlayerSideChoice(humanVsBotDraft.side);
          gameModeController.setBotDifficulty(humanVsBotDraft.difficulty);
          gameModeController.startSoloGame(humanVsBotDraft.side, humanVsBotDraft.difficulty);
          setHumanVsBotDraft(null);
        },
        suspendedPersona !== 'custom' ? suspendedPersona : undefined,
      );
    };
  } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
    startSetupGame = gameModeController.startHumanVsHumanLocalGame;
  } else {
    startSetupGame = () =>
      startHumanVsBotGameWithChoice(gameModeController.botDifficulty, () =>
        gameModeController.startSoloGame(gameModeController.playerSideChoice),
      );
  }

  let humanVsBotSaveNotice: 'save' | 'replace' | 'failed' | undefined;
  if (humanVsBotDraft) {
    if (humanVsBotSaveFailed) {
      humanVsBotSaveNotice = 'failed';
    } else if (findSuspendedHumanVsBot(humanVsBotDraft.difficulty)) {
      humanVsBotSaveNotice = 'replace';
    } else {
      humanVsBotSaveNotice = 'save';
    }
  }

  const { styleMode, currentBoardTheme, currentPieceTheme, showCoordinates } = useBoardPieceTheme();
  const activeSide = humanVsBotDraft?.side ?? gameModeController.playerSideChoice;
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
          if (humanVsBotDraft) {
            setHumanVsBotDraft(null);
            setHumanVsBotSaveFailed(false);
          } else gameModeController.requestGoHome();
        }}
        draftingHumanVsBot={humanVsBotDraft !== null}
        {...(humanVsBotSaveNotice !== undefined ? { humanVsBotSaveNotice } : {})}
        playerSide={activeSide}
        onSideChange={
          humanVsBotDraft
            ? (side) => setHumanVsBotDraft({ ...humanVsBotDraft, side })
            : onSoloSideChange
        }
        difficulty={humanVsBotDraft?.difficulty ?? gameModeController.botDifficulty}
        onDifficultyChange={
          humanVsBotDraft
            ? (difficulty) => setHumanVsBotDraft({ ...humanVsBotDraft, difficulty })
            : gameModeController.setBotDifficulty
        }
        customSettings={gameModeController.customBotSettings}
        onOpenCustomSettings={() => gameModeController.setIsCustomDifficultyModalOpen(true)}
        soloPaceMs={gameModeController.soloResponsePaceMs}
        onSoloPaceChange={gameModeController.setSoloResponsePaceMs}
        timeControl={humanVsBotDraft?.control ?? gameModeController.timeControl}
        onTimeControlChange={
          humanVsBotDraft
            ? (control) => setHumanVsBotDraft({ ...humanVsBotDraft, control })
            : gameModeController.setTimeControl
        }
        engineMode={engineAnalysis.engineSettings.engineMode}
        onOpenAnalysisSettings={() => windows.setIsGeneralSettingsOpen(true)}
        labAids={labAids}
        onLabAidChange={onLabAidChange}
        isFallbackActive={engineAnalysis.isFallbackActive}
        suspendedHumanVsBotPersonas={suspendedHumanVsBotMatches.map(
          (suspended) => suspended.snapshot.opponent.persona,
        )}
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
