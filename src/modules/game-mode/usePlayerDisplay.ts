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
import {
  derivePlayerViews,
  type PlayerDisplayInput,
  type PlayerDisplayLabels,
  type PlayerViews,
} from '@xiangqi-forge/core/game-mode';

/** Display inputs; localized labels are resolved inside the hook. */
export type UsePlayerDisplayOptions = Omit<PlayerDisplayInput, 'labels'>;

/** Supplies localized player names, badges and clock details to the app shell. */
export function usePlayerDisplay({
  gameMode,
  metadata,
  humanColor,
  botName,
  difficulty,
  persona,
  isBotThinking,
  botEngineKinds,
  currentTurn,
  matchStatus,
  clock,
}: UsePlayerDisplayOptions): PlayerViews {
  const { t } = useI18n();

  return useMemo(() => {
    const labels: PlayerDisplayLabels = {
      human: t('playerRow.human'),
      localRed: t('playerRow.localRed'),
      localBlack: t('playerRow.localBlack'),
      redCamp: t('playerRow.redCamp'),
      blackCamp: t('playerRow.blackCamp'),
      sideRed: t('moveHistory.red'),
      sideBlack: t('moveHistory.black'),
    };
    return derivePlayerViews({
      gameMode,
      metadata,
      humanColor,
      botName,
      difficulty,
      persona,
      isBotThinking,
      botEngineKinds,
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
    isBotThinking,
    botEngineKinds,
    currentTurn,
    matchStatus,
    clock,
    t,
  ]);
}
