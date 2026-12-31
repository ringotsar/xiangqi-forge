/**
 * Setup route of the shell: the mode's setup screen and its custom-difficulty
 * window.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), JSX unchanged. A drafted humanVsBotSuspense match
 * starts from its draft (the live game is suspended only when the new game
 * actually starts); a local match starts directly; a live humanVsBot game
 * reconfigures through the same screen.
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
import { MIN_PLIES_TO_SAVE } from './useHumanVsBotSuspense';
import { MAX_SUSPENDED_PLIES } from '@xiangqi-forge/core/game-mode';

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

  const [humanVsBotStep, setHumanVsBotStep] = useState<HumanVsBotSetupStep>('bot');

  // Step 1 (bot choice) of the two-step humanVsBot setup: confirm the bot —
  // the saved-game choice dialog when that bot holds a save, the settings
  // step otherwise (also after choosing a new game in the dialog). The live
  // match being reconfigured is NOT suspended here: backing out must leave
  // it untouched (bot included) — suspension happens at the actual starts
  // (step-2 start below, or resuming a save in the choice dialog). The live
  // persona is still passed as skipPersona so a same-bot reconfigure never
  // offers the slot that the imminent suspension will overwrite.
  // The live match is only actually saved when its length is in the savable
  // range (MIN..MAX plies): outside it, suspension writes nothing, so both
  // the save notice and the same-bot skip below must stay silent/inactive.
  const livePlyCount = gameModeController.totalPlies;
  const liveSavable = livePlyCount >= MIN_PLIES_TO_SAVE && livePlyCount <= MAX_SUSPENDED_PLIES;

  const confirmHumanVsBotBotChoice = () => {
    const persona = humanVsBotDraft?.difficulty ?? gameModeController.botDifficulty;
    const livePersona = gameModeController.botDifficulty;
    const suspendedPersona =
      humanVsBotDraft && livePersona !== 'custom' && liveSavable ? livePersona : undefined;
    startHumanVsBotGameWithChoice(persona, () => setHumanVsBotStep('settings'), suspendedPersona);
  };

  let startSetupGame: () => void;
  if (humanVsBotDraft) {
    startSetupGame = () => {
      // Start of the drafted game: suspend the live match it replaces, only
      // now (backing out of the draft leaves it untouched). A failed save
      // keeps the setup open instead of losing the live match unsaved.
      if (suspendCurrentHumanVsBot().failed) return;
      gameModeController.setTimeControl(humanVsBotDraft.control);
      gameModeController.setPlayerSideChoice(humanVsBotDraft.side);
      gameModeController.setBotDifficulty(humanVsBotDraft.difficulty);
      gameModeController.startSoloGame(humanVsBotDraft.side, humanVsBotDraft.difficulty);
      setHumanVsBotDraft(null);
    };
  } else if (gameModeController.gameMode === 'humanVsHumanLocal') {
    startSetupGame = gameModeController.startHumanVsHumanLocalGame;
  } else {
    // The bot choice — and its saved-game choice — happened at step 1.
    startSetupGame = () => gameModeController.startSoloGame(gameModeController.playerSideChoice);
  }

  let humanVsBotSaveNotice: 'save' | 'replace' | 'failed' | undefined;
  if (humanVsBotDraft) {
    if (humanVsBotSaveFailed) {
      humanVsBotSaveNotice = 'failed';
    } else if (liveSavable) {
      // The notice predicts the slot the *live* game's suspension will write
      // (its own bot), not the chosen bot's slot — and only when that game is
      // actually savable; outside the range nothing is written, so announcing
      // a save or an overwrite would be wrong.
      humanVsBotSaveNotice =
        gameModeController.botDifficulty !== 'custom' &&
        findSuspendedHumanVsBot(gameModeController.botDifficulty)
          ? 'replace'
          : 'save';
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
