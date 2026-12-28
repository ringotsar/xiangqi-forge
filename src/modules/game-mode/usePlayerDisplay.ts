/**
 * Resolves the active language and memoizes the board-side player views.
 *
 * @remarks
 * This is the only i18n/React boundary for `player-display.ts`; the pure
 * derivation receives localized strings rather than importing the provider.
 *
 * @packageDocumentation
 */
import { useMemo } from 'react';
import { useI18n } from '../i18n';
import type { BotDifficulty } from '../solo-game';
import { isSoloMode } from '@xiangqi-forge/core/game-mode';
import {
  derivePlayerViews,
  type PlayerDisplayInput,
  type PlayerDisplayLabels,
  type PlayerViews,
} from '@xiangqi-forge/core/game-mode';

/** Display inputs plus the difficulty used to look up the bot's localized copy. */
export type UsePlayerDisplayOptions = Omit<PlayerDisplayInput, 'labels'> & {
  readonly botDifficulty: BotDifficulty;
};

/** Supplies localized player names, badges and clock details to the app shell. */
export function usePlayerDisplay({
  gameMode,
  metadata,
  humanColor,
  botName,
  difficulty,
  persona,
  botDifficulty,
  isBotThinking,
  isEngineFallback,
  currentTurn,
  matchStatus,
  clock,
}: UsePlayerDisplayOptions): PlayerViews {
  const { t } = useI18n();

  return useMemo(() => {
    const isSolo = isSoloMode(gameMode);
    const labels: PlayerDisplayLabels = {
      human: t('playerRow.human'),
      localRed: t('playerRow.localRed'),
      localBlack: t('playerRow.localBlack'),
      redCamp: t('playerRow.redCamp'),
      blackCamp: t('playerRow.blackCamp'),
      sideRed: t('moveHistory.red'),
      sideBlack: t('moveHistory.black'),
      botTitle: isSolo ? t(`soloGame.bots.${botDifficulty}.title`) : '',
      botDescription: isSolo ? t(`soloGame.bots.${botDifficulty}.description`) : '',
      depthLabel: isSolo ? t('engineBanner.depth') : '',
    };
    return derivePlayerViews({
      gameMode,
      metadata,
      humanColor,
      botName,
      difficulty,
      persona,
      isBotThinking,
      isEngineFallback,
      currentTurn,
      matchStatus,
      clock,
      labels,
    });
  }, [
    gameMode,
    metadata,
    humanColor,
    botName,
    difficulty,
    persona,
    botDifficulty,
    isBotThinking,
    isEngineFallback,
    currentTurn,
    matchStatus,
    clock,
    t,
  ]);
}
