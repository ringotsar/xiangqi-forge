/**
 * Renders one player's board-side compartment: identity, clock, captured
 * pieces and material balance beside the Xiangqi board.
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

/** Thinking-badge colours per engine status (green ok, red fallback, orange = future Rust). */
const THINKING_BADGE_TONES: Record<PlayerEngineStatus, string> = {
  ok: 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/90 dark:text-emerald-200',
  fallback:
    'border-red-300 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-950/90 dark:text-red-200',
  rust: 'border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-700 dark:bg-orange-950/90 dark:text-orange-200',
};

/** Clock border/background colours while the bot thinks, by engine status. */
const THINKING_CLOCK_TONES: Record<PlayerEngineStatus, string> = {
  ok: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400/80 dark:bg-emerald-950/40 dark:text-emerald-200',
  fallback:
    'border-red-500 bg-red-50 text-red-900 ring-2 ring-red-400/80 dark:bg-red-950/40 dark:text-red-200',
  rust: 'border-orange-500 bg-orange-50 text-orange-900 ring-2 ring-orange-400/80 dark:bg-orange-950/40 dark:text-orange-200',
};

/** Spinning-CPU icon colours while the bot thinks, by engine status. */
const THINKING_ICON_TONES: Record<PlayerEngineStatus, string> = {
  ok: 'text-emerald-500',
  fallback: 'text-red-500',
  rust: 'text-orange-500',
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

/**
 * Which engine computes this player's moves, as a colour code for the
 * thinking badge and clock: `ok` (standard engine, green), `fallback`
 * (degraded in-browser evaluator, red) and `rust` (orange — reserved for
 * the future Rust engine, not produced yet).
 */
export type PlayerEngineStatus = 'ok' | 'fallback' | 'rust';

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
  /** Engine colour code shown while this bot is thinking; bots default to `ok`. */
  engineStatus?: PlayerEngineStatus | undefined;
}

/** Clock state and presentation settings for a board-side compartment. */
export interface CompartmentClockProps {
  remainingMs: number;
  active: boolean;
  flagged: boolean;
  low: boolean;
}

/** Inputs for rendering one player's captured pieces and board-side details. */
export interface PlayerCompartmentProps {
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

/** Displays one player's identity, clock, captured pieces and material balance. */
export const PlayerCompartment: React.FC<PlayerCompartmentProps> = ({
  position,
  camp,
  player,
  clock,
  pieces,
  hasAdvantage,
  advantageValue,
  pieceTheme,
  styleMode,
  isActiveTurn = false,
}) => {
  const { t, language } = useI18n();
  const isRed = camp === 'red';
  const fallbackCampLabel = isRed ? t('playerRow.redCamp') : t('playerRow.blackCamp');

  const displayName = player?.name && player.name !== '?' ? player.name : fallbackCampLabel;
  const eloDisplay = player?.elo && player.elo !== '?' ? `(${player.elo})` : undefined;

  // Engine colour code while the bot thinks: green standard engine, red
  // fallback evaluator, orange reserved for the future Rust engine.
  const thinkingTone: PlayerEngineStatus | undefined =
    isActiveTurn && player?.isBot && player?.isThinking ? (player.engineStatus ?? 'ok') : undefined;

  const advantageText = t('ui.captured.advantageText')
    .replace('{diff}', formatDiffValue(advantageValue, language))
    .replace('{camp}', isRed ? t('moveHistory.red') : t('moveHistory.black'));

  return (
    <div
      data-testid={`player-compartment-${position}`}
      data-camp={camp}
      data-position={position}
      className={`relative ${position === 'top' ? 'z-20' : 'z-10'} grid h-14 w-full min-w-0 grid-cols-[42px_minmax(0,1fr)_auto] grid-rows-[20px_20px] items-center gap-x-3 gap-y-0.5 rounded-lg border border-border-warm bg-surface-card px-3 py-1.5 text-xs text-text-primary select-none transition-colors duration-200 sm:flex sm:h-auto sm:min-h-[44px] sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-2 sm:py-2`}
    >
      {/* Portrait avatar disc (PMB-02): same 42px disc for both camps, spans both rows.
          Hidden at sm+ where the historical single-row avatar inside identity shows. */}
      <div
        data-testid={`player-avatar-disc-${camp}`}
        className={`relative col-start-1 row-span-2 flex h-[42px] w-[42px] items-center justify-center justify-self-center rounded-full border shadow-sm sm:hidden ${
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
          <Bot className="h-6 w-6" aria-hidden="true" />
        ) : (
          <User className="h-6 w-6" aria-hidden="true" />
        )}
        {isActiveTurn && <span aria-hidden="true" className="avatar-turn-ring" />}
      </div>

      {/* Identity row: name line (row 1 in portrait; single-row profile at sm+). */}
      <div className="col-start-2 row-start-1 flex h-5 min-w-0 flex-nowrap items-center gap-2 sm:h-auto sm:min-h-5 sm:flex-wrap sm:basis-[240px]">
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
              <span aria-hidden="true" className="avatar-turn-ring avatar-turn-ring--compact" />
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
              <span aria-hidden="true" className="avatar-turn-ring avatar-turn-ring--compact" />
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
              className="player-info-trigger group relative flex items-center cursor-help flex-shrink-0 appearance-none border-0 bg-transparent p-0"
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

        {/* Visible active-turn badge removed (PMB-02): the rotating green ring
            around the avatar says it (user improvement, 2026-12-27). The
            bot-thinking badge now sits in the clock's slot (see below). */}
        {isActiveTurn && !(player?.isBot && player?.isThinking) && (
          <span className="sr-only">{t('playerRow.toMove')}</span>
        )}
      </div>

      {/* Thinking badge (untimed only): pinned where the clock would sit in a
          timed game — top-right in portrait (grid column 3, row 1) and in the
          clock's flex slot at sm+ on desktop too (user request, 2026-12-28).
          Colour-coded by engine: green standard engine, red fallback,
          orange reserved for the future Rust engine. */}
      {!clock && thinkingTone && (
        <span
          data-testid={`active-turn-badge-${camp}`}
          data-engine-status={thinkingTone}
          className={`col-start-3 row-start-1 flex h-5 items-center self-center gap-1 rounded border px-1.5 py-0 text-[9px] font-black uppercase tracking-wider shadow-xs flex-shrink-0 sm:h-auto sm:py-0.5 ${THINKING_BADGE_TONES[thinkingTone]}`}
        >
          <Cpu className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
          <span className="hidden sm:inline">{t('ui.common.thinking')}</span>
          <span className="sr-only">{t('ui.common.thinking')}</span>
        </span>
      )}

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
          data-engine-status={thinkingTone}
          className={`col-start-3 row-start-1 flex items-center self-center gap-1.5 px-2.5 py-0.5 leading-none rounded-lg border font-mono text-xs sm:py-1 sm:text-sm sm:leading-normal font-extrabold tabular-nums transition-all shadow-xs flex-shrink-0 ${
            thinkingTone
              ? THINKING_CLOCK_TONES[thinkingTone]
              : clock.active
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
              className={`w-3.5 h-3.5 animate-spin flex-shrink-0 ${thinkingTone ? THINKING_ICON_TONES[thinkingTone] : 'text-amber-500'}`}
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
          Both compartments share the same locked row heights (20px rows,
          gap 2px: 20 + 2 + 20 + py-1.5 (12) + borders (2) = 56px total, the
          42px disc spanning 20 + 2 + 20 exactly). The clock
          box is capped at the same 20px in portrait (py-0.5, leading-none) —
          at 26px it stretched row 1 and the whole block (capture report,
          2026-12-28). The material badge sits right after the captures list
          (the list no longer grows: flex-[0_1_auto]). So the bot
          block no longer grows taller than the human one. Grid placement is
          explicit (identity row 1, captures row 2)
          even without a clock — otherwise the captures wrapper auto-places on
          row 1 and the untimed human block collapses (user report, 2026-12-28).
          The compartment border never changes with the turn (no amber ring);
          only the avatar's rotating green contour signals it.
          Locked again on capture `image-2` (2026-12-28): the bot card still
          measured ~80px vs ~56px for the human. Root cause found — the
          bot-only info `<button>` inherits the global coarse-pointer touch
          rule (`min-height: 44px` in `index.css`), stretching portrait row 1
          to 44px while the human row stays 20px. The trigger is now exempt
          (`.player-info-trigger`) and both portrait rows are locked to 20px
          (`grid-rows-[20px_20px]`, root `h-14` = 56px) for BOTH camps: same
          structure, same height, whatever bot-only content row 1 carries.
          The captures list no longer wraps in portrait either: it scrolls
          horizontally inside its own row (`overflow-x-auto`, `pb-1` leaves
          room for the count badges hanging 4px below each token), so row 2
          can never grow the card. Capture `image-3` (2026-12-28) then showed
          the list's own scrollbar drawn over the tokens' bottoms and the
          centered scrollport pushing a token across the card border: the
          row is now pinned `items-start` (no vertical centering inside a
          scroll container) and the scrollbar is hidden in portrait. At
          `sm:` the historical wrapping flow is restored unchanged. */}
      <div className="col-start-2 row-start-2 flex h-5 min-w-0 flex-nowrap items-start gap-1.5 sm:contents">
        <div
          data-testid={`captured-pieces-list-${position}`}
          className="flex h-6 min-w-0 flex-[0_1_auto] flex-nowrap items-start gap-1 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-auto sm:flex-wrap sm:items-center sm:overflow-visible sm:pb-0"
        >
          {/* No "aucune prise" mention (user request, 2026-12-28): an empty
              list simply renders nothing in its reserved row. */}
          {pieces.map((group) => (
            <MiniPieceToken
              key={`${group.color}-${group.type}`}
              group={group}
              pieceTheme={pieceTheme}
              styleMode={styleMode}
            />
          ))}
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
