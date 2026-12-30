/**
 * Setup route of the shell: the mode's setup screen and its custom-difficulty
 * window.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. A drafted humanVsBotSuspense match
 * starts from its draft (the live game is suspended when the bot choice is
 * confirmed, step 1 of the two-step setup); a local match starts directly; a
 * live humanVsBot game reconfigures through the same screen.
 *
 * @packageDocumentation
 */
import { useState } from 'react';
import { parseFen } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiBoard } from '../board-ui/XiangqiBoard';
import { useBoardPieceTheme } from '../board-ui/board-theme-context';
import { SetupScreen, type HumanVsBotSetupStep } from './SetupScreen';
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
    replacementPersona,
  } = humanVsBotSuspense;

  const [humanVsBotStep, setHumanVsBotStep] = useState<HumanVsBotSetupStep>('bot');

  // Step 1 (bot choice) of the two-step humanVsBot setup: confirm the bot —
  // the saved-game choice dialog when that bot holds a save, the settings
  // step otherwise (also after choosing a new game in the dialog). A drafted
  // live match is suspended here, as it was at the former single-screen start,
  // so resuming another bot's save from the dialog preserves it.
  const confirmHumanVsBotBotChoice = () => {
    const persona = humanVsBotDraft?.difficulty ?? gameModeController.botDifficulty;
    const livePersona = gameModeController.botDifficulty;
    const suspendedPersona = humanVsBotDraft && livePersona !== 'custom' ? livePersona : undefined;
    if (humanVsBotDraft && !suspendCurrentHumanVsBot()) return;
    startHumanVsBotGameWithChoice(persona, () => setHumanVsBotStep('settings'), suspendedPersona);
  };

  let startSetupGame: () => void;
  if (humanVsBotDraft) {
    startSetupGame = () => {
      // The live game was already suspended at bot confirmation (step 1).
      // The armed replacement bot also skips the choice dialog here: its
      // « Nouvelle partie » answer is already given, erase pending at 2 plies.
      const suspendedPersona = gameModeController.botDifficulty;
      const skipPersona =
        replacementPersona === humanVsBotDraft.difficulty
          ? replacementPersona
          : suspendedPersona !== 'custom'
            ? suspendedPersona
            : undefined;
      startHumanVsBotGameWithChoice(
        humanVsBotDraft.difficulty,
        () => {
          gameModeController.setTimeControl(humanVsBotDraft.control);
          gameModeController.setPlayerSideChoice(humanVsBotDraft.side);
          gameModeController.setBotDifficulty(humanVsBotDraft.difficulty);
          gameModeController.startSoloGame(humanVsBotDraft.side, humanVsBotDraft.difficulty);
          setHumanVsBotDraft(null);
        },
        skipPersona,
      );
    };
  } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
    startSetupGame = gameModeController.startHumanVsHumanLocalGame;
  } else {
    startSetupGame = () =>
      startHumanVsBotGameWithChoice(
        gameModeController.botDifficulty,
        () => gameModeController.startSoloGame(gameModeController.playerSideChoice),
        // Armed replacement bot: « Nouvelle partie » was already chosen and
        // the save is erased at two plies — the start must not re-ask.
        replacementPersona === gameModeController.botDifficulty ? replacementPersona : undefined,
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
        humanVsBotStep={humanVsBotStep}
        onHumanVsBotStepChange={setHumanVsBotStep}
        onConfirmBotChoice={confirmHumanVsBotBotChoice}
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
