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
import { isSoloMode } from './types';
import {
  derivePlayerViews,
  type PlayerDisplayInput,
  type PlayerDisplayLabels,
  type PlayerViews,
} from './player-display';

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
      currentTurn,
      matchStatus,
      clock,
      labels,
    });
  }, [
    gameMode,
    metadata.red,
    metadata.black,
    metadata.redElo,
    metadata.blackElo,
    humanColor,
    botName,
    difficulty.elo,
    difficulty.depth,
    persona.avatar,
    botDifficulty,
    isBotThinking,
    currentTurn,
    matchStatus,
    clock.remainingMs.red,
    clock.remainingMs.black,
    clock.activeColor,
    clock.flaggedColor,
    t,
  ]);
}
