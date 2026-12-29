/**
 * Application binding of the shared player compartment (`@xiangqi-forge/ui`).
 *
 * @remarks
 * The rendering itself lives in `packages/ui/src/PlayerCompartment.tsx` (also
 * mounted by the design system, §6.31, with French labels); this module
 * only injects the compartment's localized strings from the app i18n context
 * and keeps the historical `board-ui` import surface (`PlayerCompartment`,
 * `MiniPieceToken`, `PlayerDetails`, …) for the board and tests.
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  MiniPieceToken as UiMiniPieceToken,
  PlayerCompartment as UiPlayerCompartment,
  type CompartmentClockProps as UiCompartmentClockProps,
  type PlayerCompartmentLabels,
  type PlayerCompartmentProps as UiPlayerCompartmentProps,
} from '@xiangqi-forge/ui';
import type { PieceType } from '@xiangqi-forge/core/xiangqi-core';
import { formatClockTime } from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n/i18n-context';
import { formatDiffValue, type CapturedPieceGroup } from './captured-pieces';
import type { PieceStyleMode, PieceTheme } from './types';

export type { PlayerCompartmentLabels, PlayerDetails, PlayerEngineStatus } from '@xiangqi-forge/ui';

/**
 * App-side clock inputs: raw remaining time. This binding formats it with
 * `formatClockTime` before reaching the shared primitive, whose clock label
 * arrives pre-formatted (keeping `@xiangqi-forge/ui` out of time-control).
 */
export interface CompartmentClockProps extends Omit<UiCompartmentClockProps, 'label'> {
  remainingMs: number;
}

/** App-side compartment inputs: the shared props minus injected labels, with the raw clock. */
export type PlayerCompartmentProps = Omit<UiPlayerCompartmentProps, 'labels' | 'clock'> & {
  clock?: CompartmentClockProps | undefined;
};

/** Maps piece types to their `ui.pieces.*` i18n key suffix. */
const PIECE_NAME_KEYS: Record<PieceType, string> = {
  k: 'king',
  r: 'chariot',
  c: 'cannon',
  h: 'horse',
  e: 'elephant',
  a: 'advisor',
  p: 'soldier',
};

type Translate = ReturnType<typeof useI18n>['t'];
type FormatNumber = ReturnType<typeof useI18n>['formatNumber'];

/** Builds the captured-piece tooltip exactly as the shared token expects it. */
function buildPieceTooltip(
  t: Translate,
  formatNumber: FormatNumber,
  group: CapturedPieceGroup,
): string {
  return t('ui.pieces.tooltip')
    .replace('{count}', String(group.count))
    .replace('{piece}', t(`ui.pieces.${PIECE_NAME_KEYS[group.type]}`))
    .replace('{camp}', group.color === 'red' ? t('moveHistory.red') : t('moveHistory.black'))
    .replace('{value}', formatNumber(group.value));
}

interface MiniPieceTokenProps {
  group: CapturedPieceGroup;
  pieceTheme?: PieceTheme | undefined;
  styleMode?: PieceStyleMode | undefined;
}

/** Renders a compact piece token for the captured-piece display. */
export const MiniPieceToken = React.memo(function MiniPieceToken(props: MiniPieceTokenProps) {
  const { t, formatNumber } = useI18n();
  return <UiMiniPieceToken {...props} tooltip={buildPieceTooltip(t, formatNumber, props.group)} />;
});

/** Displays one player's identity, clock, captured pieces and material balance. */
export const PlayerCompartment: React.FC<PlayerCompartmentProps> = (props) => {
  const { t, language, formatNumber } = useI18n();
  const labels: PlayerCompartmentLabels = {
    redCamp: t('playerRow.redCamp'),
    blackCamp: t('playerRow.blackCamp'),
    toMove: t('playerRow.toMove'),
    thinking: t('ui.common.thinking'),
    clockAria: t('ui.captured.clockAria'),
    advantageTitle: t('ui.captured.advantageText')
      .replace('{diff}', formatDiffValue(props.advantageValue, language))
      .replace('{camp}', props.camp === 'red' ? t('moveHistory.red') : t('moveHistory.black')),
    materialDiffLabel: formatDiffValue(props.advantageValue, language),
    engineFallback: t('ui.common.engineFallback'),
    engineRust: t('ui.common.engineRust'),
    fallbackAlertTitle: t('soloGame.fallbackAlertTitle'),
    pieceTooltip: (group) => buildPieceTooltip(t, formatNumber, group),
  };
  const { clock, ...rest } = props;
  const uiClock: UiCompartmentClockProps | undefined = clock
    ? {
        active: clock.active,
        flagged: clock.flagged,
        low: clock.low,
        label: formatClockTime(clock.remainingMs),
      }
    : undefined;
  return <UiPlayerCompartment {...rest} clock={uiClock} labels={labels} />;
};
