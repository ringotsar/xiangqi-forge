/**
 * Renders captured-piece and player details beside the Xiangqi board.
 *
 * @remarks
 * This presentation component receives game and clock state through props; it
 * must not own move rules or mutate the game model.
 *
 * @packageDocumentation
 */
import React from 'react';
import { PieceColor, PieceType } from '@xiangqi-forge/core/xiangqi-core';
import { PieceStyleMode, PieceTheme } from './types';
import { CapturedPieceGroup, formatDiffValue } from './captured-pieces';
import { PieceArtwork } from './PieceArtwork';
import { useI18n } from '../i18n/i18n-context';
import { Bot, Cpu, Clock3, Info } from 'lucide-react';
import { formatClockTime } from '@xiangqi-forge/core/time-control';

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

interface MiniPieceTokenProps {
  group: CapturedPieceGroup;
  pieceTheme?: PieceTheme | undefined;
  styleMode?: PieceStyleMode | undefined;
}

/** Renders a compact piece token for the captured-piece display. */
export const MiniPieceToken = React.memo(function MiniPieceToken({
  group,
  pieceTheme,
  styleMode: propStyleMode,
}: MiniPieceTokenProps) {
  const { t, formatNumber } = useI18n();
  const tokenId = React.useId().replaceAll(':', '');
  // Stable piece object: a fresh literal per render would defeat PieceArtwork's memo.
  const piece = React.useMemo(
    () => ({ id: `captured_${tokenId}`, type: group.type, color: group.color }),
    [tokenId, group.type, group.color],
  );
  const isRed = group.color === 'red';
  const tooltip = t('ui.pieces.tooltip')
    .replace('{count}', String(group.count))
    .replace('{piece}', t(`ui.pieces.${PIECE_NAME_KEYS[group.type]}`))
    .replace('{camp}', isRed ? t('moveHistory.red') : t('moveHistory.black'))
    .replace('{value}', formatNumber(group.value));

  return (
    <div
      data-testid={`captured-piece-token-${group.color}-${group.type}`}
      title={tooltip}
      className="relative flex items-center justify-center select-none group cursor-help transition-transform hover:scale-110 flex-shrink-0"
      style={{ width: 28, height: 28 }}
    >
      <svg width="28" height="28" viewBox="-28 -28 56 56" className="overflow-visible">
        <PieceArtwork piece={piece} radius={24} pieceTheme={pieceTheme} styleMode={propStyleMode} />
      </svg>

      {/* Multiplier count badge (if > 1) */}
      {group.count > 1 && (
        <span
          data-testid={`captured-count-${group.color}-${group.type}`}
          className={`absolute -bottom-1 -right-1 min-w-[15px] h-[15px] px-1 flex items-center justify-center text-[9px] font-extrabold rounded-full shadow-md border ${
            isRed
              ? 'bg-red-600 text-white border-white dark:border-slate-800'
              : 'bg-slate-700 text-white border-white dark:border-slate-800'
          }`}
        >
          {group.count}
        </span>
      )}
    </div>
  );
});

/** Player identity and score details displayed beside the board. */
export interface PlayerDetails {
  name?: string | undefined;
  elo?: string | number | undefined;
  subtitle?: string | undefined;
  description?: string | undefined;
  avatar?: string | undefined;
  isBot?: boolean | undefined;
  isHuman?: boolean | undefined;
  isThinking?: boolean | undefined;
}

/** Clock state and presentation settings for a board-side compartment. */
export interface CompartmentClockProps {
  remainingMs: number;
  active: boolean;
  flagged: boolean;
  low: boolean;
}

/** Inputs for rendering one player's captured pieces and board-side details. */
export interface CapturedPiecesCompartmentProps {
  position: 'top' | 'bottom';
  camp: PieceColor;
  player?: PlayerDetails | undefined;
  clock?: CompartmentClockProps | undefined;
  pieces: CapturedPieceGroup[];
  hasAdvantage: boolean;
  advantageValue: number;
  materialTotal?: number | undefined;
  displayMode?: 'captured' | 'eliminated' | undefined;
  onToggleDisplayMode?: (() => void) | undefined;
  pieceTheme?: PieceTheme | undefined;
  styleMode?: PieceStyleMode | undefined;
  isActiveTurn?: boolean | undefined;
}

/** Displays a player's captured pieces, material balance, and optional clock. */
export const CapturedPiecesCompartment: React.FC<CapturedPiecesCompartmentProps> = ({
  position,
  camp,
  player,
  clock,
  pieces,
  hasAdvantage,
  advantageValue,
  displayMode = 'captured',
  pieceTheme,
  styleMode,
  isActiveTurn = false,
}) => {
  const { t, language } = useI18n();
  const isRed = camp === 'red';
  const fallbackCampLabel = isRed ? t('playerRow.redCamp') : t('playerRow.blackCamp');

  const displayName = player?.name && player.name !== '?' ? player.name : fallbackCampLabel;
  const eloDisplay = player?.elo && player.elo !== '?' ? `(${player.elo})` : undefined;

  const totalPiecesCount = pieces.reduce((sum, g) => sum + g.count, 0);

  const emptyText =
    displayMode === 'captured' ? t('ui.captured.emptyCaptured') : t('ui.captured.emptyEliminated');

  const advantageText = t('ui.captured.advantageText')
    .replace('{diff}', formatDiffValue(advantageValue, language))
    .replace('{camp}', isRed ? t('moveHistory.red') : t('moveHistory.black'));

  return (
    <div
      data-testid={`captured-pieces-${position}`}
      data-camp={camp}
      data-position={position}
      className={`relative ${position === 'top' ? 'z-20' : 'z-10'} w-full min-w-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-2 rounded-lg border text-xs select-none transition-colors duration-200 min-h-[44px] ${
        isRed
          ? 'bg-red-50/70 dark:bg-red-950/20 border-red-200/80 dark:border-red-900/40'
          : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800'
      } ${isActiveTurn ? 'ring-1 ring-amber-400/60 dark:ring-amber-500/50' : ''}`}
    >
      {/* Identity gets its own row on phones; narrow board frames may wrap the clock too. */}
      <div className="flex min-w-0 basis-full flex-wrap items-center gap-2 sm:basis-[240px]">
        {/* Player / Camp Avatar */}
        {player?.avatar ? (
          <span
            className="text-base select-none flex-shrink-0 leading-none"
            role="img"
            aria-label={displayName}
          >
            {player.avatar}
          </span>
        ) : player?.isBot ? (
          <div
            className={`p-1 rounded-md flex-shrink-0 ${
              isRed
                ? 'bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
            }`}
            title="Fairy-Stockfish"
          >
            <Bot className="w-3.5 h-3.5" />
          </div>
        ) : (
          <div className="relative flex items-center flex-shrink-0">
            <div
              className={`w-3.5 h-3.5 rounded-full border shadow-sm flex items-center justify-center ${
                isRed
                  ? 'bg-red-600 border-red-700 text-white'
                  : 'bg-slate-800 border-slate-900 text-slate-100'
              }`}
            />
            {isActiveTurn && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse ring-1 ring-white dark:ring-slate-900"
                title={!clock ? t('playerRow.toMove') : undefined}
              />
            )}
          </div>
        )}

        {/* Player Name and Elo */}
        <div className="flex min-w-0 flex-1 basis-28 items-center gap-1.5">
          <span
            data-testid={`player-name-${camp}`}
            className={`font-bold tracking-tight text-xs truncate max-w-[100px] sm:max-w-[150px] ${
              isRed ? 'text-red-700 dark:text-red-300' : 'text-slate-800 dark:text-slate-100'
            }`}
            title={displayName}
          >
            {displayName}
          </span>
          {eloDisplay && (
            <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono flex-shrink-0">
              {eloDisplay}
            </span>
          )}
          {player?.description && (
            <button
              type="button"
              data-testid={`player-info-trigger-${camp}`}
              className="group relative flex items-center cursor-help flex-shrink-0 appearance-none border-0 bg-transparent p-0"
              aria-label={
                player.subtitle
                  ? `${player.subtitle} - ${player.description.replace(/\n/g, ' ')}`
                  : player.description.replace(/\n/g, ' ')
              }
            >
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors" />
              <div
                role="tooltip"
                data-testid={`player-info-tooltip-${camp}`}
                className={`hidden group-hover:block group-focus-within:block absolute left-0 ${
                  position === 'top' ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                } z-30 w-56 p-2 rounded-lg bg-slate-900/95 text-slate-100 dark:bg-slate-800/95 text-[10px] leading-tight shadow-xl border border-slate-700 pointer-events-none backdrop-blur-sm`}
              >
                {player.subtitle && (
                  <div className="font-bold text-amber-400 mb-0.5">{player.subtitle}</div>
                )}
                <div className="whitespace-pre-line text-slate-300">{player.description}</div>
              </div>
            </button>
          )}
        </div>

        {/* Active turn badge: shown in untimed modes (!clock), omitted when clock decrements */}
        {isActiveTurn &&
          !clock &&
          (player?.isBot && player?.isThinking ? (
            <span
              data-testid={`active-turn-badge-${camp}`}
              className="text-[9px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 flex items-center gap-1 shadow-xs flex-shrink-0"
            >
              <Cpu className="w-2.5 h-2.5 animate-spin text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{t('ui.common.thinking')}</span>
            </span>
          ) : (
            <span
              data-testid={`active-turn-badge-${camp}`}
              className="text-[9px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 flex-shrink-0"
            >
              {t('playerRow.toMove')}
            </span>
          ))}

        {/* Clock Timer */}
        {clock && (
          <div
            data-testid={`clock-${camp}`}
            data-active={clock.active}
            data-flagged={clock.flagged}
            title={
              isActiveTurn && player?.isBot && player?.isThinking
                ? t('ui.common.thinking')
                : undefined
            }
            className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-xs sm:text-sm font-extrabold tabular-nums transition-all shadow-xs flex-shrink-0 ${
              clock.active
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/80'
                : clock.flagged
                  ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                  : isRed
                    ? 'border-red-200/80 dark:border-red-900/60 bg-white/90 dark:bg-slate-900/90 text-red-700 dark:text-red-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200'
            } ${clock.low ? 'text-red-600 dark:text-red-400 animate-pulse font-black' : ''}`}
          >
            {isActiveTurn && player?.isBot && player?.isThinking ? (
              <Cpu
                className="w-3.5 h-3.5 text-amber-500 animate-spin flex-shrink-0"
                aria-label={t('ui.common.thinking')}
              />
            ) : (
              <Clock3
                className={`w-3.5 h-3.5 ${clock.active ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`}
              />
            )}
            <span
              role="timer"
              aria-label={`${displayName} — ${t('ui.captured.clockAria')}`}
              aria-live="off"
            >
              {formatClockTime(clock.remainingMs)}
            </span>
            {isActiveTurn && player?.isBot && player?.isThinking && (
              <span className="sr-only">{t('ui.common.thinking')}</span>
            )}
          </div>
        )}
      </div>

      {/* Wrap rather than scroll or clip; padding leaves room for multiplier badges. */}
      <div
        data-testid={`captured-pieces-list-${position}`}
        className="flex min-w-0 flex-[1_1_140px] flex-wrap items-center gap-2 p-1"
      >
        {pieces.length > 0 ? (
          pieces.map((group) => (
            <MiniPieceToken
              key={`${group.color}-${group.type}`}
              group={group}
              pieceTheme={pieceTheme}
              styleMode={styleMode}
            />
          ))
        ) : (
          <span className="text-[11px] italic text-slate-600 dark:text-slate-400">{emptyText}</span>
        )}
      </div>

      {/* Right section: Material differential badge */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {hasAdvantage && advantageValue > 0 ? (
          <div
            data-testid={`material-diff-${camp}`}
            title={advantageText}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-xs tracking-tight shadow-sm border ${
              isRed
                ? 'bg-red-500/15 text-red-600 dark:bg-red-500/25 dark:text-red-300 border-red-500/30'
                : 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300 border-emerald-500/30'
            }`}
          >
            <span>{formatDiffValue(advantageValue, language)}</span>
          </div>
        ) : totalPiecesCount > 0 ? (
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
            {t('ui.captured.pieceCount').replace('{count}', String(totalPiecesCount))}
          </span>
        ) : null}
      </div>
    </div>
  );
};
