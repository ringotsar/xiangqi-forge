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
 * dialog leaves the saved game untouched (user decision, 2026-12-30): the
 * next suspension for that bot overwrites it, and a new game left before
 * two plies saves nothing — either way the old save stays resumable until
 * then.
 *
 * @packageDocumentation */
import { useCallback, useRef, useState } from 'react';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { GameModeController } from '../game-mode';
import type { BotDifficulty, BotPresetDifficulty, PlayerSideChoice } from '../solo-game';
import { BOT_PRESET_DIFFICULTIES } from '@xiangqi-forge/core/solo-game';
import { MAX_SUSPENDED_PLIES, snapshotProgress } from '@xiangqi-forge/core/game-mode';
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
}

/** The saved game a start-of-game choice is pending for. */
export interface HumanVsBotResumeChoiceRequest {
  suspended: SuspendedHumanVsBotMatch;
}

/** Minimum plies before a left match is worth a save slot (user decision, 2026-12-30). */
export const MIN_PLIES_TO_SAVE = 2;

/** True when the difficulty owns a suspended-match slot (built-in bots only). */
function isSuspendedHumanVsBotPersona(
  difficulty: BotDifficulty,
): difficulty is SuspendedHumanVsBotPersona {
  return BOT_PRESET_DIFFICULTIES.some((preset) => preset === difficulty);
}

/** Draft, suspend and resume state of the humanVsBot matches. */
export function useHumanVsBotSuspense({
  gameModeController,
  setIsAtHome,
  setMobileSheetOpen,
}: HumanVsBotSuspenseInput): {
  humanVsBotDraft: HumanVsBotMatchDraft | null;
  setHumanVsBotDraft: (draft: HumanVsBotMatchDraft | null) => void;
  suspendedHumanVsBotMatches: SuspendedHumanVsBotMatch[];
  findSuspendedHumanVsBot: (persona: SuspendedHumanVsBotPersona) => SuspendedHumanVsBotMatch | null;
  humanVsBotSaveFailed: boolean;
  setHumanVsBotSaveFailed: (failed: boolean) => void;
  savedNoticePersona: SuspendedHumanVsBotPersona | null;
  setSavedNoticePersona: (persona: SuspendedHumanVsBotPersona | null) => void;
  dismissSavedNotice: () => void;
  willSuspendHumanVsBot: boolean;
  willPrepareHumanVsBot: boolean;
  suspendCurrentHumanVsBot: () => {
    persona: SuspendedHumanVsBotPersona | null;
    failed: boolean;
  };
  clearHumanVsBotSaveFailed: () => void;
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

  const willSuspendHumanVsBot =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.pendingModeChange === 'home';
  const willPrepareHumanVsBot =
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.pendingModeChange === 'humanVsBot';

  const refreshSuspendedHumanVsBotMatches = () =>
    setSuspendedHumanVsBotMatches(loadAllSuspendedHumanVsBotMatches());

  const findSuspendedHumanVsBot = (
    persona: SuspendedHumanVsBotPersona,
  ): SuspendedHumanVsBotMatch | null =>
    suspendedHumanVsBotMatches.find((match) => match.snapshot.opponent.persona === persona) ?? null;

  const suspendCurrentHumanVsBot = (): {
    persona: SuspendedHumanVsBotPersona | null;
    failed: boolean;
  } => {
    const snapshot = gameModeController.captureHumanVsBotMatch();
    const gameInProgress =
      gameModeController.gameMode === 'humanVsBot' && gameModeController.matchStatus === 'playing';
    // Never claim success on a null snapshot (or a custom game, which must not
    // be stored under its preset persona) while a match is in progress.
    if (!snapshot || gameModeController.botDifficulty === 'custom') {
      if (gameInProgress) {
        setHumanVsBotSaveFailed(true);
        return { persona: null, failed: true };
      }
      setHumanVsBotSaveFailed(false);
      return { persona: null, failed: false };
    }
    const progress = snapshotProgress(snapshot);
    if (!progress) {
      // A captured snapshot always reparses (built from the live record);
      // anything else is treated as a failed save rather than losing the match.
      setHumanVsBotSaveFailed(true);
      return { persona: null, failed: true };
    }
    if (progress.plies < MIN_PLIES_TO_SAVE || progress.plies > MAX_SUSPENDED_PLIES) {
      // Outside the savable range, leaving proceeds without saving (no toast
      // either): too short to be worth a slot, or beyond the safety cap,
      // where a pathological game must never trap the player — the live game
      // and its draw rules are unaffected either way.
      gameModeController.cancelPendingBot();
      setHumanVsBotSaveFailed(false);
      return { persona: null, failed: false };
    }
    if (!saveSuspendedHumanVsBotMatch(snapshot)) {
      setHumanVsBotSaveFailed(true);
      return { persona: null, failed: true };
    }
    // Capture, save and cancel run in one synchronous block: no engine answer
    // can slip between the snapshot and the cancellation. Cancelling only
    // after a successful save keeps the bot thinking if the save failed.
    gameModeController.cancelPendingBot();
    setHumanVsBotSaveFailed(false);
    refreshSuspendedHumanVsBotMatches();
    return { persona: snapshot.opponent.persona, failed: false };
  };

  const leaveHumanVsBotMatch = (): boolean => {
    const { persona, failed } = suspendCurrentHumanVsBot();
    if (failed) return false;
    if (persona) setSavedNoticePersona(persona);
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
    if (!willSuspendHumanVsBot || !suspendCurrentHumanVsBot().failed)
      gameModeController.confirmPendingModeChange();
  };

  const resumeSuspendedHumanVsBot = (persona: SuspendedHumanVsBotPersona): boolean => {
    const suspended = loadSuspendedHumanVsBotMatch(persona);
    if (!suspended) return false;
    if (!gameModeController.resumeHumanVsBotGame(suspended.snapshot)) return false;
    clearSuspendedHumanVsBotMatch(persona);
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
    if (cleared) setSavedNoticePersona(null);
    return cleared;
  };

  const startHumanVsBotGameWithChoice = (
    persona: BotDifficulty,
    startNewGame: () => void,
    skipPersona?: SuspendedHumanVsBotPersona | undefined,
  ): void => {
    // `skipPersona` is the bot whose game was suspended by this very start
    // (reconfigure draft): its slot now holds that game, so offering to
    // resume it would only ask about the game just left.
    const saved =
      isSuspendedHumanVsBotPersona(persona) && persona !== skipPersona
        ? findSuspendedHumanVsBot(persona)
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
    if (!request) return;
    // If the target save vanished or corrupted since the dialog opened,
    // leave the live match (and its pending bot) completely untouched.
    if (!loadSuspendedHumanVsBotMatch(request.suspended.snapshot.opponent.persona)) return;
    // Resuming replaces the live match: suspend it first so it stays
    // resumable; a failed save aborts the resume instead of losing it.
    if (suspendCurrentHumanVsBot().failed) return;
    resumeSuspendedHumanVsBot(request.suspended.snapshot.opponent.persona);
  };

  const chooseResumeChoiceNewGame = (): void => {
    const start = takePendingStart();
    setResumeChoiceRequest(null);
    // The saved game stays untouched (user decision, 2026-12-30): the next
    // suspension for that bot overwrites it, and leaving the new game
    // before two plies saves nothing — the old save remains resumable.
    start?.();
  };

  const cancelResumeChoice = (): void => {
    setResumeChoiceRequest(null);
    takePendingStart();
  };

  const clearHumanVsBotSaveFailed = useCallback(() => {
    setHumanVsBotSaveFailed(false);
  }, []);

  const dismissSavedNotice = useCallback(() => {
    setSavedNoticePersona(null);
  }, []);

  return {
    humanVsBotDraft,
    setHumanVsBotDraft,
    suspendedHumanVsBotMatches,
    findSuspendedHumanVsBot,
    humanVsBotSaveFailed,
    setHumanVsBotSaveFailed,
    savedNoticePersona,
    setSavedNoticePersona,
    dismissSavedNotice,
    willSuspendHumanVsBot,
    willPrepareHumanVsBot,
    suspendCurrentHumanVsBot,
    clearHumanVsBotSaveFailed,
    leaveHumanVsBotMatch,
    confirmMatchTransition,
    discardSavedNotice,
    startHumanVsBotGameWithChoice,
    resumeChoiceRequest,
    chooseResumeChoiceContinue,
    chooseResumeChoiceNewGame,
    cancelResumeChoice,
  };
}
