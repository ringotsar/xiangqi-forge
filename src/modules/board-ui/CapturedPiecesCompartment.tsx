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
import { Bot, Cpu, Clock3, Info, User } from 'lucide-react';
import { Badge } from '@xiangqi-forge/ui';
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
      style={{ width: 20, height: 20 }}
    >
      <svg width="20" height="20" viewBox="-28 -28 56 56" className="overflow-visible">
        <PieceArtwork piece={piece} radius={24} pieceTheme={pieceTheme} styleMode={propStyleMode} />
      </svg>

      {/* Multiplier count badge (if > 1) */}
      {group.count > 1 && (
        <span
          data-testid={`captured-count-${group.color}-${group.type}`}
          className={`absolute -bottom-1 -right-1 min-w-[12px] h-[12px] px-0.5 flex items-center justify-center text-[8px] leading-none font-extrabold rounded-full shadow-md border ${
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
      className={`relative ${position === 'top' ? 'z-20' : 'z-10'} grid w-full min-w-0 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg border border-border-warm bg-surface-card px-3 py-1.5 text-xs text-text-primary select-none transition-colors duration-200 min-h-[68px] sm:min-h-0 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-2 sm:py-2 ${
        isActiveTurn ? 'ring-1 ring-amber-400/60 dark:ring-amber-500/50' : ''
      }`}
    >
      {/* Portrait avatar disc (PMB-02): same 56px disc for both camps, spans both rows.
          Hidden at sm+ where the historical single-row avatar inside identity shows. */}
      <div
        data-testid={`player-avatar-disc-${camp}`}
        className={`relative row-span-2 flex h-14 w-14 items-center justify-center justify-self-center rounded-full border shadow-sm sm:hidden ${
          player?.isBot
            ? 'border-border-badge-warm bg-surface-badge-warm text-text-primary'
            : isRed
              ? 'border-brand-cinnabar-end bg-brand-cinnabar text-white'
              : 'border-slate-900 bg-slate-800 text-white dark:border-slate-700'
        }`}
      >
        {player?.avatar ? (
          <span className="text-2xl leading-none" aria-hidden="true">
            {player.avatar}
          </span>
        ) : player?.isBot ? (
          <Bot className="h-7 w-7" aria-hidden="true" />
        ) : (
          <User className="h-7 w-7" aria-hidden="true" />
        )}
        {isActiveTurn && (
          <span
            aria-hidden="true"
            className="absolute -top-1 left-1/2 h-[10px] w-[10px] -translate-x-1/2 animate-pulse rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900"
          />
        )}
      </div>

      {/* Identity row: name line (row 1 in portrait; single-row profile at sm+). */}
      <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-2 sm:basis-[240px]">
        {/* Player / Camp Avatar */}
        {player?.avatar ? (
          <span
            className="hidden text-base select-none flex-shrink-0 leading-none sm:inline-block"
            role="img"
            aria-label={displayName}
          >
            {player.avatar}
          </span>
        ) : player?.isBot ? (
          <div
            className={`relative hidden p-1 rounded-md flex-shrink-0 sm:block ${
              isRed
                ? 'bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
            }`}
            title="Fairy-Stockfish"
          >
            <Bot className="w-3.5 h-3.5" />
            {isActiveTurn && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-[10px] w-[10px] animate-pulse rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900"
              />
            )}
          </div>
        ) : (
          <div className="relative hidden items-center flex-shrink-0 sm:flex">
            <div
              className={`w-3.5 h-3.5 rounded-full border shadow-sm flex items-center justify-center ${
                isRed
                  ? 'bg-red-600 border-red-700 text-white'
                  : 'bg-slate-800 border-slate-900 text-slate-100'
              }`}
            />
            {isActiveTurn && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-[10px] w-[10px] animate-pulse rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900"
              />
            )}
          </div>
        )}

        {/* Player Name and Elo */}
        <div className="flex min-w-0 flex-1 basis-28 items-center gap-1.5">
          <span
            data-testid={`player-name-${camp}`}
            className="font-bold tracking-tight text-xs text-text-primary truncate sm:max-w-[150px]"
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

        {/* Visible active-turn badge removed (PMB-02): the green dot on the avatar says it;
            the bot-thinking badge stays (untimed only, as before). */}
        {isActiveTurn && !clock && player?.isBot && player?.isThinking && (
          <span
            data-testid={`active-turn-badge-${camp}`}
            className="text-[9px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 flex items-center gap-1 shadow-xs flex-shrink-0"
          >
            <Cpu
              className="w-2.5 h-2.5 animate-spin text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{t('ui.common.thinking')}</span>
            <span className="sr-only">{t('ui.common.thinking')}</span>
          </span>
        )}
        {isActiveTurn && !(player?.isBot && player?.isThinking) && (
          <span className="sr-only">{t('playerRow.toMove')}</span>
        )}
      </div>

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
          className={`col-start-3 row-start-1 flex items-center self-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-xs sm:text-sm font-extrabold tabular-nums transition-all shadow-xs flex-shrink-0 ${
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

      {/* Row 2 in portrait: captured pieces, then material badge. The clock sits in
          row 1 after the name (historical position). At sm+ this wrapper dissolves
          (contents) so captures/badge keep their historical single-row flow.
          Captures scroll horizontally in portrait instead of wrapping, so both
          compartments keep the same fixed height (68px) whatever the count. */}
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:contents">
        <div
          data-testid={`captured-pieces-list-${position}`}
          className="flex min-h-6 min-w-0 flex-[1_1_140px] flex-nowrap items-center gap-1 overflow-x-auto p-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible"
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
            <span className="text-[11px] italic text-text-secondary">{emptyText}</span>
          )}
        </div>

        {/* Material differential badge (primitive Badge since PMB-02) */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {hasAdvantage && advantageValue > 0 && (
            <span title={advantageText} className="inline-flex">
              <Badge tone={isRed ? 'danger' : 'success'} testId={`material-diff-${camp}`}>
                {formatDiffValue(advantageValue, language)}
              </Badge>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
