/**
 * Drafting and suspension of solo matches across shell routes (PMB-07).
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), extended for the per-persona slots (D4):
 * leaving a live human-vs-bot match suspends it into its bot's slot so it can
 * be resumed later; the "configure a new solo match" transition instead
 * drafts the next match and keeps the current one on screen until it starts.
 * `suspendCurrentSolo` never reports success on a null snapshot while a game
 * is in progress — leaving must never navigate away from an unsaved match
 * (the frozen clock answers `capture()` during a pause, PMB-06, so Quitter
 * works there too). A custom-difficulty game is never saved under its
 * underlying preset persona.
 *
 * @packageDocumentation */
import { useRef, useState } from 'react';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { GameModeController } from '../game-mode';
import type { BotDifficulty, BotPresetDifficulty, PlayerSideChoice } from '../solo-game';
import {
  clearSuspendedSoloMatch,
  loadAllSuspendedSoloMatches,
  loadSuspendedSoloMatch,
  saveSuspendedSoloMatch,
  type SuspendedSoloMatch,
  type SuspendedSoloPersona,
} from '../solo-game/solo-match-storage';

/** A solo match drafted on the setup screen but not started yet. */
export interface SoloMatchDraft {
  side: PlayerSideChoice;
  difficulty: BotPresetDifficulty;
  control: TimeControl;
}

/** Inputs of {@link useSoloSuspense}. */
export interface SoloSuspenseInput {
  gameModeController: GameModeController;
  setIsAtHome: (atHome: boolean) => void;
  setMobileSheetOpen: (open: boolean) => void;
}

/** The saved game a start-of-game choice is pending for. */
export interface SoloResumeChoiceRequest {
  suspended: SuspendedSoloMatch;
}

const PRESET_PERSONAS: readonly string[] = ['easy', 'medium', 'hard', 'expert'];

/** Draft, suspend and resume state of the solo matches. */
export function useSoloSuspense({
  gameModeController,
  setIsAtHome,
  setMobileSheetOpen,
}: SoloSuspenseInput): {
  soloDraft: SoloMatchDraft | null;
  setSoloDraft: (draft: SoloMatchDraft | null) => void;
  suspendedSolos: SuspendedSoloMatch[];
  findSuspendedSolo: (persona: SuspendedSoloPersona) => SuspendedSoloMatch | null;
  soloSaveFailed: boolean;
  setSoloSaveFailed: (failed: boolean) => void;
  savedNoticePersona: SuspendedSoloPersona | null;
  setSavedNoticePersona: (persona: SuspendedSoloPersona | null) => void;
  willSuspendSolo: boolean;
  willPrepareSolo: boolean;
  suspendCurrentSolo: () => boolean;
  leaveSoloMatch: () => boolean;
  confirmMatchTransition: () => void;
  resumeSuspendedSolo: (persona: SuspendedSoloPersona) => boolean;
  startSoloGameWithChoice: (
    persona: BotDifficulty,
    startNewGame: () => void,
    skipPersona?: SuspendedSoloPersona | undefined,
  ) => void;
  resumeChoiceRequest: SoloResumeChoiceRequest | null;
  chooseResumeChoiceContinue: () => void;
  chooseResumeChoiceNewGame: () => void;
  cancelResumeChoice: () => void;
} {
  const [soloDraft, setSoloDraft] = useState<SoloMatchDraft | null>(null);
  const [suspendedSolos, setSuspendedSolos] = useState<SuspendedSoloMatch[]>(
    loadAllSuspendedSoloMatches,
  );
  const [soloSaveFailed, setSoloSaveFailed] = useState(false);
  const [savedNoticePersona, setSavedNoticePersona] = useState<SuspendedSoloPersona | null>(null);
  const [resumeChoiceRequest, setResumeChoiceRequest] = useState<SoloResumeChoiceRequest | null>(
    null,
  );
  const pendingStartRef = useRef<(() => void) | null>(null);

  const willSuspendSolo =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.pendingModeChange === 'home';
  const willPrepareSolo =
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.pendingModeChange === 'humanVsBot';

  const refreshSuspendedSolos = () => setSuspendedSolos(loadAllSuspendedSoloMatches());

  const findSuspendedSolo = (persona: SuspendedSoloPersona): SuspendedSoloMatch | null =>
    suspendedSolos.find((match) => match.snapshot.opponent.persona === persona) ?? null;

  const suspendCurrentSolo = (): boolean => {
    const snapshot = gameModeController.captureSoloMatch();
    const gameInProgress =
      gameModeController.gameMode === 'humanVsBot' && gameModeController.matchStatus === 'playing';
    // Never claim success on a null snapshot (or a custom game, which must not
    // be stored under its preset persona) while a match is in progress.
    if (!snapshot || gameModeController.botDifficulty === 'custom') {
      if (gameInProgress) {
        setSoloSaveFailed(true);
        return false;
      }
      setSoloSaveFailed(false);
      return true;
    }
    if (!saveSuspendedSoloMatch(snapshot)) {
      setSoloSaveFailed(true);
      return false;
    }
    // Capture, save and cancel run in one synchronous block: no engine answer
    // can slip between the snapshot and the cancellation. Cancelling only
    // after a successful save keeps the bot thinking if the save failed.
    gameModeController.cancelPendingBot();
    setSoloSaveFailed(false);
    refreshSuspendedSolos();
    return true;
  };

  const leaveSoloMatch = (): boolean => {
    const snapshot = gameModeController.captureSoloMatch();
    if (!suspendCurrentSolo()) return false;
    if (snapshot) setSavedNoticePersona(snapshot.opponent.persona);
    gameModeController.resetModeState();
    setMobileSheetOpen(false);
    setIsAtHome(true);
    return true;
  };

  const confirmMatchTransition = () => {
    if (willPrepareSolo) {
      if (gameModeController.botDifficulty === 'custom') return;
      setMobileSheetOpen(false);
      setSoloDraft({
        side: gameModeController.playerSideChoice,
        difficulty: gameModeController.botDifficulty,
        control: gameModeController.timeControl,
      });
      gameModeController.cancelPendingModeChange();
      return;
    }
    if (!willSuspendSolo || suspendCurrentSolo()) gameModeController.confirmPendingModeChange();
  };

  const resumeSuspendedSolo = (persona: SuspendedSoloPersona): boolean => {
    const suspended = loadSuspendedSoloMatch(persona);
    if (!suspended) return false;
    if (!gameModeController.resumeSoloGame(suspended.snapshot)) return false;
    clearSuspendedSoloMatch(persona);
    refreshSuspendedSolos();
    setSoloDraft(null);
    setSavedNoticePersona(null);
    setIsAtHome(false);
    return true;
  };

  const startSoloGameWithChoice = (
    persona: BotDifficulty,
    startNewGame: () => void,
    skipPersona?: SuspendedSoloPersona | undefined,
  ): void => {
    // `skipPersona` is the bot whose game was suspended by this very start
    // (reconfigure draft): its slot now holds that game, so offering to
    // resume it would only ask about the game just left.
    const saved =
      PRESET_PERSONAS.includes(persona) && persona !== skipPersona
        ? findSuspendedSolo(persona as SuspendedSoloPersona)
        : null;
    if (!saved) {
      startNewGame();
      return;
    }
    pendingStartRef.current = startNewGame;
    setResumeChoiceRequest({ suspended: saved });
  };

  const takePendingStart = (): (() => void) | null => {
    const start = pendingStartRef.current;
    pendingStartRef.current = null;
    return start;
  };

  const chooseResumeChoiceContinue = (): void => {
    const request = resumeChoiceRequest;
    setResumeChoiceRequest(null);
    takePendingStart();
    if (request) resumeSuspendedSolo(request.suspended.snapshot.opponent.persona);
  };

  const chooseResumeChoiceNewGame = (): void => {
    const request = resumeChoiceRequest;
    const start = takePendingStart();
    setResumeChoiceRequest(null);
    if (request) {
      clearSuspendedSoloMatch(request.suspended.snapshot.opponent.persona);
      refreshSuspendedSolos();
    }
    start?.();
  };

  const cancelResumeChoice = (): void => {
    setResumeChoiceRequest(null);
    takePendingStart();
  };

  return {
    soloDraft,
    setSoloDraft,
    suspendedSolos,
    findSuspendedSolo,
    soloSaveFailed,
    setSoloSaveFailed,
    savedNoticePersona,
    setSavedNoticePersona,
    willSuspendSolo,
    willPrepareSolo,
    suspendCurrentSolo,
    leaveSoloMatch,
    confirmMatchTransition,
    resumeSuspendedSolo,
    startSoloGameWithChoice,
    resumeChoiceRequest,
    chooseResumeChoiceContinue,
    chooseResumeChoiceNewGame,
    cancelResumeChoice,
  };
}
