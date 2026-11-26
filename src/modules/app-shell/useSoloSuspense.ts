/**
 * Drafting and suspension of a solo match across shell routes.
 *
 * @remarks
 * Extracted from `App.tsx` (lot 10). Leaving a live human-vs-bot match for the
 * home screen suspends it in storage (so it can be resumed later); the
 * "configure a new solo match" transition instead drafts the next match and
 * keeps the current one on screen until it starts. The controller owns the
 * match, this hook owns the drafts and the suspended copy.
 *
 * @packageDocumentation */
import { useState } from 'react';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { GameModeController } from '../game-mode';
import {
  clearSuspendedSoloMatch,
  loadSuspendedSoloMatch,
  saveSuspendedSoloMatch,
} from '../solo-game/solo-match-storage';
import type { BotPresetDifficulty, PlayerSideChoice } from '../solo-game';
import type { SoloMatchSnapshot } from '@xiangqi-forge/core/game-mode';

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

/** Draft, suspend and resume state of the solo match. */
export function useSoloSuspense({
  gameModeController,
  setIsAtHome,
  setMobileSheetOpen,
}: SoloSuspenseInput): {
  soloDraft: SoloMatchDraft | null;
  setSoloDraft: (draft: SoloMatchDraft | null) => void;
  suspendedSolo: SoloMatchSnapshot | null;
  setSuspendedSolo: (match: SoloMatchSnapshot | null) => void;
  soloSaveFailed: boolean;
  setSoloSaveFailed: (failed: boolean) => void;
  willSuspendSolo: boolean;
  willPrepareSolo: boolean;
  suspendCurrentSolo: () => boolean;
  confirmMatchTransition: () => void;
  resumeSuspendedSolo: () => boolean;
} {
  const [soloDraft, setSoloDraft] = useState<SoloMatchDraft | null>(null);
  const [suspendedSolo, setSuspendedSolo] = useState(loadSuspendedSoloMatch);
  const [soloSaveFailed, setSoloSaveFailed] = useState(false);

  const willSuspendSolo =
    gameModeController.gameMode === 'humanVsBot' && gameModeController.pendingModeChange === 'home';
  const willPrepareSolo =
    gameModeController.gameMode === 'humanVsBot' &&
    gameModeController.pendingModeChange === 'humanVsBot';

  const suspendCurrentSolo = (): boolean => {
    const snapshot = gameModeController.captureSoloMatch();
    if (snapshot && !saveSuspendedSoloMatch(snapshot)) {
      setSoloSaveFailed(true);
      return false;
    }
    if (snapshot) setSuspendedSolo(snapshot);
    setSoloSaveFailed(false);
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

  const resumeSuspendedSolo = (): boolean => {
    if (!suspendedSolo || !clearSuspendedSoloMatch()) return false;
    if (!gameModeController.resumeSoloGame(suspendedSolo)) return false;
    setSuspendedSolo(null);
    setIsAtHome(false);
    return true;
  };

  return {
    soloDraft,
    setSoloDraft,
    suspendedSolo,
    setSuspendedSolo,
    soloSaveFailed,
    setSoloSaveFailed,
    willSuspendSolo,
    willPrepareSolo,
    suspendCurrentSolo,
    confirmMatchTransition,
    resumeSuspendedSolo,
  };
}
