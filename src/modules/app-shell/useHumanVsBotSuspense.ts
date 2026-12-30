/**
 * Drafting and suspension of humanVsBot matches across shell routes (PMB-07).
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10), extended for the per-persona slots (D4):
 * leaving a live human-vs-bot match suspends it into its bot's slot so it can
 * be resumed later; the "configure a new solo match" transition instead
 * drafts the next match and keeps the current one on screen until it starts.
 * `suspendCurrentHumanVsBot` never reports success on a null snapshot while a game
 * is in progress — leaving must never navigate away from an unsaved match
 * (the frozen clock answers `capture()` during a pause, PMB-06, so Quitter
 * works there too). A custom-difficulty game is never saved under its
 * underlying preset persona. Choosing « Nouvelle partie » in the resume
 * dialog does not erase the saved game right away (user decision,
 * 2026-12-30): the slot is cleared only once the replacement game against
 * that bot reaches two plies, so backing out — or leaving the replacement
 * game earlier — keeps the saved game resumable.
 *
 * @packageDocumentation */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { GameModeController } from '../game-mode';
import type { BotDifficulty, BotPresetDifficulty, PlayerSideChoice } from '../solo-game';
import {
  clearSuspendedHumanVsBotMatch,
  loadAllSuspendedHumanVsBotMatches,
  loadSuspendedHumanVsBotMatch,
  saveSuspendedHumanVsBotMatch,
  type SuspendedHumanVsBotMatch,
  type SuspendedHumanVsBotPersona,
} from '../solo-game/human-vs-bot-match-storage';

/** A humanVsBot match drafted on the setup screen but not started yet. */
export interface HumanVsBotMatchDraft {
  side: PlayerSideChoice;
  difficulty: BotPresetDifficulty;
  control: TimeControl;
}

/** Inputs of {@link useHumanVsBotSuspense}. */
export interface HumanVsBotSuspenseInput {
  gameModeController: GameModeController;
  setIsAtHome: (atHome: boolean) => void;
  setMobileSheetOpen: (open: boolean) => void;
  /**
   * Plies of the game session on screen; watched to erase a replaced save
   * only once the replacement game reaches two plies.
   */
  totalPlies: number;
}

/** The saved game a start-of-game choice is pending for. */
export interface HumanVsBotResumeChoiceRequest {
  suspended: SuspendedHumanVsBotMatch;
}

const PRESET_PERSONAS: readonly string[] = ['easy', 'medium', 'hard', 'expert'];

/** Minimum plies before a left match is worth a save slot (user decision, 2026-12-30). */
const MIN_PLIES_TO_SAVE = 2;

/** Draft, suspend and resume state of the humanVsBot matches. */
export function useHumanVsBotSuspense({
  gameModeController,
  setIsAtHome,
  setMobileSheetOpen,
  totalPlies,
}: HumanVsBotSuspenseInput): {
  humanVsBotDraft: HumanVsBotMatchDraft | null;
  setHumanVsBotDraft: (draft: HumanVsBotMatchDraft | null) => void;
  suspendedHumanVsBotMatches: SuspendedHumanVsBotMatch[];
  findSuspendedHumanVsBot: (persona: SuspendedHumanVsBotPersona) => SuspendedHumanVsBotMatch | null;
  humanVsBotSaveFailed: boolean;
  setHumanVsBotSaveFailed: (failed: boolean) => void;
  savedNoticePersona: SuspendedHumanVsBotPersona | null;
  setSavedNoticePersona: (persona: SuspendedHumanVsBotPersona | null) => void;
  willSuspendHumanVsBot: boolean;
  willPrepareHumanVsBot: boolean;
  suspendCurrentHumanVsBot: () => boolean;
  leaveHumanVsBotMatch: () => boolean;
  confirmMatchTransition: () => void;
  /** Discards the just-saved match behind the home toast (stays home). */
  discardSavedNotice: () => boolean;
  startHumanVsBotGameWithChoice: (
    persona: BotDifficulty,
    startNewGame: () => void,
    skipPersona?: SuspendedHumanVsBotPersona | undefined,
  ) => void;
  resumeChoiceRequest: HumanVsBotResumeChoiceRequest | null;
  /** Bot whose saved game the armed replacement will erase at two plies. */
  replacementPersona: SuspendedHumanVsBotPersona | null;
  chooseResumeChoiceContinue: () => void;
  chooseResumeChoiceNewGame: () => void;
  cancelResumeChoice: () => void;
} {
  const [humanVsBotDraft, setHumanVsBotDraft] = useState<HumanVsBotMatchDraft | null>(null);
  const [suspendedHumanVsBotMatches, setSuspendedHumanVsBotMatches] = useState<
    SuspendedHumanVsBotMatch[]
  >(loadAllSuspendedHumanVsBotMatches);
  const [humanVsBotSaveFailed, setHumanVsBotSaveFailed] = useState(false);
  const [savedNoticePersona, setSavedNoticePersona] = useState<SuspendedHumanVsBotPersona | null>(
    null,
  );
  const [resumeChoiceRequest, setResumeChoiceRequest] =
    useState<HumanVsBotResumeChoiceRequest | null>(null);
  const pendingStartRef = useRef<(() => void) | null>(null);
  // Bot whose saved game a « Nouvelle partie » choice replaces: the slot is
  // erased only when the replacement game against this bot reaches two plies.
  const [replacementPersona, setReplacementPersona] = useState<SuspendedHumanVsBotPersona | null>(
    null,
  );
  // Latched once the replacement session is seen at zero plies, so a stale
  // ply count from a previous game behind the setup cannot trigger the erase.
  const replacementStartedRef = useRef(false);

  const willSuspendHumanVsBot =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.pendingModeChange === 'home';
  const willPrepareHumanVsBot =
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.pendingModeChange === 'humanVsBot';

  const refreshSuspendedHumanVsBotMatches = useCallback(() => {
    setSuspendedHumanVsBotMatches(loadAllSuspendedHumanVsBotMatches());
  }, []);

  const findSuspendedHumanVsBot = (
    persona: SuspendedHumanVsBotPersona,
  ): SuspendedHumanVsBotMatch | null =>
    suspendedHumanVsBotMatches.find((match) => match.snapshot.opponent.persona === persona) ?? null;

  const suspendCurrentHumanVsBot = (): boolean => {
    const snapshot = gameModeController.captureHumanVsBotMatch();
    const gameInProgress =
      gameModeController.gameMode === 'humanVsBot' && gameModeController.matchStatus === 'playing';
    // Never claim success on a null snapshot (or a custom game, which must not
    // be stored under its preset persona) while a match is in progress.
    if (!snapshot || gameModeController.botDifficulty === 'custom') {
      if (gameInProgress) {
        setHumanVsBotSaveFailed(true);
        return false;
      }
      setHumanVsBotSaveFailed(false);
      return true;
    }
    if (snapshot.moves.length < MIN_PLIES_TO_SAVE) {
      // Leaving proceeds without saving (see leaveHumanVsBotMatch for the
      // matching toast suppression): the pending bot is cancelled exactly as
      // after a successful save, since the match is being left either way.
      gameModeController.cancelPendingBot();
      setHumanVsBotSaveFailed(false);
      return true;
    }
    if (!saveSuspendedHumanVsBotMatch(snapshot)) {
      setHumanVsBotSaveFailed(true);
      return false;
    }
    // Capture, save and cancel run in one synchronous block: no engine answer
    // can slip between the snapshot and the cancellation. Cancelling only
    // after a successful save keeps the bot thinking if the save failed.
    gameModeController.cancelPendingBot();
    setHumanVsBotSaveFailed(false);
    refreshSuspendedHumanVsBotMatches();
    return true;
  };

  const leaveHumanVsBotMatch = (): boolean => {
    const snapshot = gameModeController.captureHumanVsBotMatch();
    if (!suspendCurrentHumanVsBot()) return false;
    if (snapshot && snapshot.moves.length >= MIN_PLIES_TO_SAVE)
      setSavedNoticePersona(snapshot.opponent.persona);
    gameModeController.resetModeState();
    setMobileSheetOpen(false);
    setIsAtHome(true);
    return true;
  };

  const confirmMatchTransition = () => {
    if (willPrepareHumanVsBot) {
      if (gameModeController.botDifficulty === 'custom') return;
      setMobileSheetOpen(false);
      setHumanVsBotDraft({
        side: gameModeController.playerSideChoice,
        difficulty: gameModeController.botDifficulty,
        control: gameModeController.timeControl,
      });
      gameModeController.cancelPendingModeChange();
      return;
    }
    if (!willSuspendHumanVsBot || suspendCurrentHumanVsBot())
      gameModeController.confirmPendingModeChange();
  };

  const liveGameMode = gameModeController.gameMode;
  const liveBotDifficulty = gameModeController.botDifficulty;

  // Deferred replacement (user decision, 2026-12-30): « Nouvelle partie »
  // only arms the replacement; the saved slot is erased when the new game
  // against that bot actually reaches two plies.
  useEffect(() => {
    if (!replacementPersona) return;
    if (totalPlies === 0) {
      replacementStartedRef.current = true;
      return;
    }
    if (!replacementStartedRef.current) return;
    if (liveGameMode !== 'humanVsBot' || liveBotDifficulty !== replacementPersona) return;
    if (totalPlies < MIN_PLIES_TO_SAVE) return;
    if (clearSuspendedHumanVsBotMatch(replacementPersona)) {
      replacementStartedRef.current = false;
      setReplacementPersona(null);
      refreshSuspendedHumanVsBotMatches();
    }
  }, [
    replacementPersona,
    totalPlies,
    liveGameMode,
    liveBotDifficulty,
    refreshSuspendedHumanVsBotMatches,
  ]);

  const resumeSuspendedHumanVsBot = (persona: SuspendedHumanVsBotPersona): boolean => {
    const suspended = loadSuspendedHumanVsBotMatch(persona);
    if (!suspended) return false;
    if (!gameModeController.resumeHumanVsBotGame(suspended.snapshot)) return false;
    clearSuspendedHumanVsBotMatch(persona);
    setReplacementPersona(null);
    replacementStartedRef.current = false;
    refreshSuspendedHumanVsBotMatches();
    setHumanVsBotDraft(null);
    setSavedNoticePersona(null);
    setIsAtHome(false);
    return true;
  };

  // Toast Supprimer (user decision, 2026-12-30): forget the just-saved game —
  // clear its slot and stay home; resuming remains available from the setup
  // start choice while the save exists. On a storage failure the toast
  // stays (round-2 review B3) so the user can retry or close it explicitly.
  const discardSavedNotice = (): boolean => {
    if (!savedNoticePersona) return true;
    const cleared = clearSuspendedHumanVsBotMatch(savedNoticePersona);
    refreshSuspendedHumanVsBotMatches();
    if (cleared) {
      setReplacementPersona(null);
      replacementStartedRef.current = false;
      setSavedNoticePersona(null);
    }
    return cleared;
  };

  const startHumanVsBotGameWithChoice = (
    persona: BotDifficulty,
    startNewGame: () => void,
    skipPersona?: SuspendedHumanVsBotPersona | undefined,
  ): void => {
    // `skipPersona` is the bot whose game was suspended by this very start
    // (reconfigure draft): its slot now holds that game, so offering to
    // resume it would only ask about the game just left. Start sites also
    // pass the armed replacement persona (« Nouvelle partie » already
    // chosen): its save is erased at two plies, so the start must not
    // re-ask the choice.
    const saved =
      PRESET_PERSONAS.includes(persona) && persona !== skipPersona
        ? findSuspendedHumanVsBot(persona as SuspendedHumanVsBotPersona)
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
    if (request) resumeSuspendedHumanVsBot(request.suspended.snapshot.opponent.persona);
  };

  const chooseResumeChoiceNewGame = (): void => {
    const request = resumeChoiceRequest;
    const start = takePendingStart();
    setResumeChoiceRequest(null);
    if (request) {
      // No erase yet (user decision, 2026-12-30): the slot is cleared only
      // once the replacement game reaches two plies (see the effect above).
      replacementStartedRef.current = false;
      setReplacementPersona(request.suspended.snapshot.opponent.persona);
    }
    start?.();
  };

  const cancelResumeChoice = (): void => {
    setResumeChoiceRequest(null);
    takePendingStart();
  };

  return {
    humanVsBotDraft,
    setHumanVsBotDraft,
    suspendedHumanVsBotMatches,
    findSuspendedHumanVsBot,
    humanVsBotSaveFailed,
    setHumanVsBotSaveFailed,
    savedNoticePersona,
    setSavedNoticePersona,
    willSuspendHumanVsBot,
    willPrepareHumanVsBot,
    suspendCurrentHumanVsBot,
    leaveHumanVsBotMatch,
    confirmMatchTransition,
    discardSavedNotice,
    startHumanVsBotGameWithChoice,
    resumeChoiceRequest,
    replacementPersona,
    chooseResumeChoiceContinue,
    chooseResumeChoiceNewGame,
    cancelResumeChoice,
  };
}
