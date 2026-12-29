/**
 * Solo setup selections of the mode controller (extracted for the 500-line cap).
 *
 * @remarks
 * Owns the human side choice, the actual human colour, the picked preset
 * difficulty (the laboratory plays the custom bot whatever it is), the custom
 * difficulty settings and the presentation pace of the next solo game. The
 * controller keeps consuming the same names; only the declarations moved.
 *
 * @packageDocumentation
 */
import { useState } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { GameMode } from '@xiangqi-forge/core/game-mode';
import { opponentDifficultyInMode } from '@xiangqi-forge/core/game-mode';
import {
  DEFAULT_BOT_CUSTOM_SETTINGS,
  type BotCustomSettings,
  type BotPresetDifficulty,
  type PlayerSideChoice,
} from '../solo-game';
import { useMirroredState } from './useMirroredState';

/** Initial selections handed to the controller at mount. */
export interface SoloSelectionStateOptions {
  gameMode: GameMode;
  initialHumanColor?: PieceColor | undefined;
  initialBotDifficulty?: BotPresetDifficulty | undefined;
  initialCustomSettings?: BotCustomSettings | undefined;
}

/** Solo selections and their setters, consumed by the mode controller. */
export function useSoloSelectionState(options: SoloSelectionStateOptions) {
  const [playerSideChoice, setPlayerSideChoice] = useState<PlayerSideChoice>(
    options.initialHumanColor === 'black' ? 'black' : 'red',
  );
  const [actualHumanColor, setActualHumanColor] = useState<PieceColor>(
    options.initialHumanColor ?? 'red',
  );
  // Difficulty last picked among the bots; the laboratory plays the custom bot whatever it is.
  const [pickedDifficulty, setBotDifficulty] = useState<BotPresetDifficulty>(
    options.initialBotDifficulty ?? 'medium',
  );
  const botDifficulty = opponentDifficultyInMode(options.gameMode, pickedDifficulty);
  const [customBotSettings, setCustomBotSettings] = useState<BotCustomSettings>(
    () => options.initialCustomSettings ?? { ...DEFAULT_BOT_CUSTOM_SETTINGS },
  );
  // Default minimum response delay is 1 s; `null` plays the persona's own delay.
  const soloResponsePace = useMirroredState<number | null>(1000);

  return {
    playerSideChoice,
    setPlayerSideChoice,
    actualHumanColor,
    setActualHumanColor,
    pickedDifficulty,
    setBotDifficulty,
    botDifficulty,
    customBotSettings,
    setCustomBotSettings,
    soloResponsePaceMs: soloResponsePace.value,
    soloResponsePaceRef: soloResponsePace.ref,
    setSoloResponsePaceMs: soloResponsePace.set,
  };
}
