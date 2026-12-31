/**
 * Renders one player's board-side compartment: identity, clock, captured
 * pieces and material balance beside the Xiangqi board.
 *
 * @remarks
 * Shared presentation primitive (`@xiangqi-forge/ui`): the application binds
 * it through `src/modules/board-ui/PlayerCompartment.tsx`, which supplies the
 * localized `labels` from the app i18n context, while the design system
 * (§6.31) mounts this very component with French labels — one rendering,
 * no drift. This component receives game and clock state through props; it
 * must not own move rules or mutate the game model. The clock label arrives
 * pre-formatted by the caller, so this package carries no time-control code.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Bot, Cpu, Clock3, User } from 'lucide-react';
import type { CapturedPieceGroup, PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceStyleMode, PieceTheme } from '@xiangqi-forge/design/themes';
import { Badge } from './Badge';
import { PieceArtwork } from './PieceArtwork';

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
  /** Caller-localized tooltip describing this captured group. */
  tooltip: string;
}

/** Renders a compact piece token for the captured-piece display. */
export const MiniPieceToken = React.memo(function MiniPieceToken({
  group,
  pieceTheme,
  styleMode: propStyleMode,
  tooltip,
}: MiniPieceTokenProps) {
  const tokenId = React.useId().replaceAll(':', '');
  // Stable piece object: a fresh literal per render would defeat PieceArtwork's memo.
  const piece = React.useMemo(
    () => ({ id: `captured_${tokenId}`, type: group.type, color: group.color }),
    [tokenId, group.type, group.color],
  );
  const isRed = group.color === 'red';

  return (
    <div
      data-testid={`captured-piece-token-${group.color}-${group.type}`}
      title={tooltip}
      className="relative flex h-[22px] w-[22px] shrink-0 items-center justify-center select-none group cursor-help transition-transform hover:scale-110 lg:h-[35px] lg:w-[35px]"
    >
      <svg
        viewBox="-28 -28 56 56"
        className="h-[22px] w-[22px] shrink-0 overflow-visible lg:h-[35px] lg:w-[35px]"
      >
        <PieceArtwork piece={piece} radius={24} pieceTheme={pieceTheme} styleMode={propStyleMode} />
      </svg>

      {/* Multiplier count badge (if > 1) */}
      {group.count > 1 && (
        <span
          data-testid={`captured-count-${group.color}-${group.type}`}
          className={`absolute -bottom-0.5 -right-1 min-w-[12px] h-[12px] px-0.5 flex items-center justify-center text-[8px] lg:h-[15px] lg:min-w-[15px] lg:text-[9px] leading-none font-extrabold rounded-full shadow-md border ${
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
  avatar?: string | undefined;
  isBot?: boolean | undefined;
  isHuman?: boolean | undefined;
  isThinking?: boolean | undefined;
  /** Latched engine colour code of this bot; bots default to `ok`. */
  engineStatus?: PlayerEngineStatus | undefined;
  /**
   * Whether the persistent row-2 engine badge shows. Hidden in `humanVsBot`
   * (user correction, 2026-12-28) where the thinking badge/clock already
   * carry the engine colour; undefined means shown (direct consumers).
   */
  showEngineBadge?: boolean | undefined;
}

/** Clock state and presentation settings for a board-side compartment. */
export interface CompartmentClockProps {
  /**
   * Clock face text, pre-formatted by the caller (the app formats raw
   * remaining time with `formatClockTime` from
   * `@xiangqi-forge/core/time-control` in its binding).
   */
  label: string;
  active: boolean;
  flagged: boolean;
  low: boolean;
}

/**
 * Caller-localized strings for every textual surface of the compartment.
 * The application supplies them from its i18n context; the design system
 * supplies French strings. `pieceTooltip` formats one captured group's
 * tooltip, `advantageTitle`/`materialDiffLabel` are pre-substituted for the
 * current camp and material balance.
 */
export interface PlayerCompartmentLabels {
  redCamp: string;
  blackCamp: string;
  toMove: string;
  thinking: string;
  clockAria: string;
  advantageTitle: string;
  materialDiffLabel: string;
  engineFallback: string;
  engineRust: string;
  fallbackAlertTitle: string;
  pieceTooltip: (group: CapturedPieceGroup) => string;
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
  pieceTheme?: PieceTheme | undefined;
  styleMode?: PieceStyleMode | undefined;
  isActiveTurn?: boolean | undefined;
  /** Localized strings, supplied by the host application or design system. */
  labels: PlayerCompartmentLabels;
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
  labels,
}) => {
  const isRed = camp === 'red';
  const fallbackCampLabel = isRed ? labels.redCamp : labels.blackCamp;

  const displayName = player?.name && player.name !== '?' ? player.name : fallbackCampLabel;
  const eloDisplay = player?.elo && player.elo !== '?' ? `(${player.elo})` : undefined;

  // Engine colour code while the bot thinks: green standard engine, red
  // fallback evaluator, orange reserved for the future Rust engine.
  const engineStatus: PlayerEngineStatus | undefined = player?.isBot
    ? (player.engineStatus ?? 'ok')
    : undefined;
  const thinkingTone: PlayerEngineStatus | undefined =
    isActiveTurn && player?.isBot && player?.isThinking ? engineStatus : undefined;
  // Persistent engine badge pinned at row 2, right (user request, 2026-12-28):
  // shown whenever the bot's latched engine kind is degraded — red for the TS
  // fallback evaluator, orange reserved for the future Rust engine — even
  // between turns, until the next `readyok` handshake clears the latch.
  const engineBadgeTone: PlayerEngineStatus | undefined =
    player?.showEngineBadge === false
      ? undefined
      : engineStatus === 'fallback' || engineStatus === 'rust'
        ? engineStatus
        : undefined;

  return (
    <div
      data-testid={`player-compartment-${position}`}
      data-camp={camp}
      data-position={position}
      className={`relative ${position === 'top' ? 'z-20' : 'z-10'} flex h-14 w-full min-w-0 items-center gap-x-3 rounded-lg border border-border-warm bg-surface-card px-3 py-1.5 text-xs text-text-primary select-none transition-colors duration-200 sm:h-[66px] sm:text-sm lg:h-[82px]`}
    >
      {/* Avatar disc (PMB-02, unified 2026-12-28): same round disc for both
          camps at every width, spanning both rows — 42px on mobile, 52px at
          sm+ where the compartment is a little taller (66px). */}
      <div
        data-testid={`player-avatar-disc-${camp}`}
        className={`relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border shadow-sm sm:h-[52px] sm:w-[52px] sm:border-2 ${
          player?.isBot
            ? 'border-border-badge-warm bg-surface-badge-warm text-text-primary'
            : isRed
              ? 'border-brand-cinnabar-end bg-brand-cinnabar text-white'
              : 'border-slate-900 bg-slate-800 text-white dark:border-slate-700'
        }`}
      >
        {player?.avatar ? (
          <span className="text-2xl leading-none sm:text-3xl" aria-hidden="true">
            {player.avatar}
          </span>
        ) : player?.isBot ? (
          <Bot className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
        ) : (
          <User className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
        )}
        {isActiveTurn && <span aria-hidden="true" className="avatar-turn-ring" />}
      </div>

      {/* Middle column: two stacked flex rows with independent widths
          (user request, 2026-12-29). Unlike the former 3-column grid, row 2
          (captures) is not taxed by the clock/thinking column width of
          row 1, which clipped the last captured token in the worst case;
          fixed row heights still lock the 56/66px totals at every width. */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-y-0.5 sm:gap-y-1">
        {/* Row 1: identity left (name and Elo only — the avatar lives in
          the disc column and the (i) info button was removed, user
          request, 2026-12-28; bot subtitle/description are no longer
          carried by PlayerDetails), clock/thinking badge pushed right. */}
        <div
          data-testid="player-compartment-row-1"
          className="flex h-5 min-w-0 items-center gap-2 sm:h-6"
        >
          <span
            data-testid={`player-name-${camp}`}
            className="min-w-0 truncate font-bold tracking-tight text-sm text-text-primary"
            title={displayName}
          >
            {displayName}
          </span>
          {eloDisplay && (
            <span className="flex-shrink-0 font-mono text-[10px] text-slate-600 dark:text-slate-400 sm:text-[11px]">
              {eloDisplay}
            </span>
          )}
          {/* Visible active-turn badge removed (PMB-02): the rotating green ring
            around the avatar says it (user improvement, 2026-12-27). The
            bot-thinking badge now sits in the clock's slot (see below). */}
          {isActiveTurn && !(player?.isBot && player?.isThinking) && (
            <span className="sr-only">{labels.toMove}</span>
          )}

          {/* Thinking badge (untimed only): pinned where the clock would sit in a
          timed game — row 1, right at every width (user
          request, 2026-12-28). Colour-coded by engine: green standard
          engine, red fallback, orange reserved for the future Rust engine. Uppercase
          micro-labels: leading-none + a 1px optical nudge centres the cap height. */}
          {!clock && thinkingTone && (
            <span
              data-testid={`active-turn-badge-${camp}`}
              data-engine-status={thinkingTone}
              className={`ml-auto flex h-5 shrink-0 items-center gap-1 rounded border px-1.5 py-0 text-[9px] font-black uppercase leading-none tracking-wider shadow-xs flex-shrink-0 sm:h-6 sm:text-[10px] ${THINKING_BADGE_TONES[thinkingTone]}`}
            >
              <Cpu className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
              <span className="hidden translate-y-px leading-none sm:inline">
                {labels.thinking}
              </span>
              <span className="sr-only">{labels.thinking}</span>
            </span>
          )}

          {/* Clock Timer */}
          {clock && (
            <div
              data-testid={`clock-${camp}`}
              data-active={clock.active}
              data-flagged={clock.flagged}
              title={
                isActiveTurn && player?.isBot && player?.isThinking ? labels.thinking : undefined
              }
              data-engine-status={thinkingTone}
              className={`ml-auto flex h-5 items-center gap-1.5 px-2.5 py-0 leading-none rounded-lg border font-mono text-xs sm:h-6 sm:text-sm font-extrabold tabular-nums transition-all shadow-xs flex-shrink-0 ${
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
                  aria-label={labels.thinking}
                />
              ) : (
                <Clock3
                  className={`w-3.5 h-3.5 ${clock.active ? 'text-amber-500 animate-pulse' : 'text-slate-400'}`}
                />
              )}
              <span
                role="timer"
                aria-label={`${displayName} — ${labels.clockAria}`}
                aria-live="off"
              >
                {clock.label}
              </span>
              {isActiveTurn && player?.isBot && player?.isThinking && (
                <span className="sr-only">{labels.thinking}</span>
              )}
            </div>
          )}
        </div>

        {/* Row 2: captured pieces, then the material-advantage badge
          hugging the last token (the list never grows: flex-[0_1_auto]
          shrinks and scrolls internally instead). The degraded-engine
          badge sits alone at row 2's right end (see below, pushed by
          ml-auto). Two stacked flex rows at every width: locked heights
          per camp — 56px on mobile (rows 20+2+20, py 12, borders 2; 42px
          disc), 66px at sm+ (rows 24+4+24, py 12, borders 2; 52px disc),
          82px at lg+ desktop (rows 24+4+40, py 12, borders 2; 35px
          captured tokens, i.e. a ~30px piece disc) — so neither the
          clock/thinking badge in row 1 nor the
          captures list in row 2 can ever stretch a compartment past the
          other camp's. Rows are width-independent (flex, user request
          2026-12-29): unlike the former 3-column grid, row 2 is not taxed
          by the clock's width, so a full captures row + advantage badge
          fits without clipping the last token (22px tokens since
          2026-12-29, 35px at lg+ desktop: the captures container caps the
          disc at its height and the count badge overflow stays tightened
          to 2px flush inside); only genuine overflow
          scrolls (single line, scrollbar hidden, tokens pinned to the row
          top — no vertical centering inside a scroll container, capture
          image-3, 2026-12-28), and the end padding keeps the last token
          fully visible at scroll end. The compartment border never
          changes with the turn (no amber ring); only the avatar's
          rotating green contour signals it, and only while the game is
          live — callers pass isActiveTurn=false once the match has
          ended, when no side is to move. The avatar disc keeps its
          liseré (border) at every width. */}
        <div
          data-testid="player-compartment-row-2"
          className="flex h-5 min-w-0 flex-nowrap items-start gap-1.5 sm:h-6 lg:h-10"
        >
          <div
            data-testid={`captured-pieces-list-${position}`}
            className="flex h-6 min-w-0 flex-[0_1_auto] flex-nowrap items-start gap-1 overflow-x-auto overflow-y-hidden pb-1 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:h-10"
          >
            {/* No "aucune prise" mention (user request, 2026-12-28): an empty
              list simply renders nothing in its reserved row. */}
            {pieces.map((group) => (
              <MiniPieceToken
                key={`${group.color}-${group.type}`}
                group={group}
                pieceTheme={pieceTheme}
                styleMode={styleMode}
                tooltip={labels.pieceTooltip(group)}
              />
            ))}
          </div>

          {/* Material differential badge (primitive Badge since PMB-02) */}
          <div className="flex items-center gap-1.5 shrink-0 self-center">
            {hasAdvantage && advantageValue > 0 && (
              <span title={labels.advantageTitle} className="inline-flex">
                <Badge tone={isRed ? 'danger' : 'success'} testId={`material-diff-${camp}`}>
                  {/* leading-none + 1px optical nudge, like the engine badge
                      below: raw text in the primitive's leading-tight sat
                      ~1px high inside the pill (user report, 2026-12-29). */}
                  <span className="translate-y-px leading-none">{labels.materialDiffLabel}</span>
                </Badge>
              </span>
            )}
          </div>

          {/* Degraded-engine badge (row 2, right): red `fallback`, orange `rust`
          (future). Latched by the bot's own engine kind — visible between
          turns too, cleared by the next successful handshake. */}
          {engineBadgeTone && (
            <span
              data-testid={`engine-kind-badge-${camp}`}
              data-engine-status={engineBadgeTone}
              title={engineBadgeTone === 'fallback' ? labels.fallbackAlertTitle : undefined}
              className={`ml-auto flex h-5 shrink-0 items-center self-center rounded border px-1.5 text-[9px] font-black uppercase leading-none tracking-wider shadow-xs sm:h-6 sm:text-[10px] ${THINKING_BADGE_TONES[engineBadgeTone]}`}
            >
              <span className="translate-y-px leading-none">
                {engineBadgeTone === 'rust' ? labels.engineRust : labels.engineFallback}
              </span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
