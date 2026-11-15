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
import { PieceColor, PieceType } from '../xiangqi-core/types';
import { CHINESE_PIECE_NAMES, WESTERN_PIECE_NAMES } from '../xiangqi-core/constants';
import { PieceStyleMode, PieceTheme } from './types';
import { CapturedPieceGroup, formatDiffValue } from './captured-pieces';
import { PieceIcon } from './PieceIcon';
import { useI18n } from '../i18n/i18n-context';
import { Bot, Cpu, Clock3, Info } from 'lucide-react';
import { formatClockTime } from '../time-control/clock';

const FRENCH_PIECE_NAMES: Record<PieceType, string> = {
  k: 'Général / Roi',
  r: 'Char / Tour',
  c: 'Canon',
  h: 'Cavalier',
  e: 'Éléphant',
  a: 'Conseiller / Garde',
  p: 'Soldat / Pion',
};

interface MiniPieceTokenProps {
  group: CapturedPieceGroup;
  pieceTheme?: PieceTheme | undefined;
  styleMode?: PieceStyleMode | undefined;
}

/** Renders a compact piece token for the captured-piece display. */
export const MiniPieceToken: React.FC<MiniPieceTokenProps> = ({
  group,
  pieceTheme,
  styleMode: propStyleMode,
}) => {
  const isRed = group.color === 'red';
  const effectiveStyleMode = pieceTheme?.styleMode ?? propStyleMode ?? 'traditional';
  const char =
    effectiveStyleMode === 'traditional'
      ? CHINESE_PIECE_NAMES[group.color][group.type]
      : WESTERN_PIECE_NAMES[group.type];

  const discGradient = pieceTheme
    ? isRed
      ? pieceTheme.redDiscGradient
      : pieceTheme.blackDiscGradient
    : isRed
    ? ['#fffdfa', '#fef2f2', '#fee2e2', '#fca5a5']
    : ['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1'];

  const rimColor = pieceTheme
    ? isRed
      ? pieceTheme.redRimColor
      : pieceTheme.blackRimColor
    : isRed
    ? '#dc2626'
    : '#334155';

  const textColor = pieceTheme
    ? isRed
      ? pieceTheme.redTextColor
      : pieceTheme.blackTextColor
    : isRed
    ? '#dc2626'
    : '#0f172a';

  const frenchName = FRENCH_PIECE_NAMES[group.type];
  const tooltip = `${group.count}x ${frenchName} (${isRed ? 'Rouge' : 'Noir'}) — Valeur : ${group.value} pt${group.value > 1 ? 's' : ''}`;

  return (
    <div
      data-testid={`captured-piece-token-${group.color}-${group.type}`}
      title={tooltip}
      className="relative flex items-center justify-center select-none group cursor-help transition-transform hover:scale-110 flex-shrink-0"
      style={{ width: 28, height: 28 }}
    >
      <svg width="28" height="28" viewBox="0 0 32 32" className="overflow-visible drop-shadow-sm">
        <defs>
          <radialGradient
            id={`mini_grad_${group.color}_${group.type}`}
            cx="35%"
            cy="30%"
            r="65%"
          >
            <stop offset="0%" stopColor={discGradient[0]} />
            <stop offset="50%" stopColor={discGradient[1]} />
            <stop offset="100%" stopColor={discGradient[3] || discGradient[2]} />
          </radialGradient>
        </defs>

        {/* Outer Disc */}
        <circle
          cx="16"
          cy="16"
          r="14"
          fill={`url(#mini_grad_${group.color}_${group.type})`}
          stroke={rimColor}
          strokeWidth="1.6"
        />

        {/* Concentric inner ring */}
        <circle
          cx="16"
          cy="16"
          r="11.5"
          fill="none"
          stroke={rimColor}
          strokeWidth="0.8"
          opacity="0.8"
        />

        {/* Center Symbol / Icon */}
        {pieceTheme?.iconSet ? (
          <g transform="translate(6, 6) scale(0.83)">
            <PieceIcon
              type={group.type}
              color={textColor}
              iconSet={pieceTheme.iconSet}
              pieceColor={group.color}
            />
          </g>
        ) : (
          <text
            x="16"
            y="20.5"
            textAnchor="middle"
            fill={textColor}
            fontSize="14"
            fontWeight="bold"
            fontFamily={
              pieceTheme?.fontFamily ??
              (effectiveStyleMode === 'traditional'
                ? '"Noto Serif SC", serif'
                : '"Cinzel", "Inter", sans-serif')
            }
          >
            {char}
          </text>
        )}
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
};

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
  formattedAdvantage?: string | undefined;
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
  formattedAdvantage,
  displayMode = 'captured',
  pieceTheme,
  styleMode,
  isActiveTurn = false,
}) => {
  const { t, language } = useI18n();
  const isRed = camp === 'red';
  const fallbackCampLabel = isRed
    ? t('playerRow.redCamp')
    : t('playerRow.blackCamp');

  const displayName = player?.name && player.name !== '?' ? player.name : fallbackCampLabel;
  const eloDisplay = player?.elo && player.elo !== '?' ? `(${player.elo})` : undefined;

  const totalPiecesCount = pieces.reduce((sum, g) => sum + g.count, 0);

  const emptyText =
    displayMode === 'captured'
      ? language === 'fr'
        ? 'Aucune prise'
        : language === 'de'
        ? 'Keine Schläge'
        : 'No captures'
      : language === 'fr'
      ? 'Aucune éliminée'
      : language === 'de'
      ? 'Keine Verluste'
      : 'No losses';

  const defaultAdvantageText =
    language === 'fr'
      ? `${formatDiffValue(advantageValue, language)} pour ${isRed ? 'Rouge' : 'Noir'}`
      : language === 'de'
      ? `${formatDiffValue(advantageValue, language)} für ${isRed ? 'Rot' : 'Schwarz'}`
      : `${formatDiffValue(advantageValue, language)} for ${isRed ? 'Red' : 'Black'}`;

  return (
    <div
      data-testid={`captured-pieces-${position}`}
      data-camp={camp}
      data-position={position}
      className={`relative ${position === 'top' ? 'z-20' : 'z-10'} w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs select-none transition-colors duration-200 backdrop-blur-sm min-h-[44px] ${
        isRed
          ? 'bg-red-50/70 dark:bg-red-950/20 border-red-200/80 dark:border-red-900/40'
          : 'bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800'
      } ${isActiveTurn ? 'ring-1 ring-amber-400/60 dark:ring-amber-500/50' : ''}`}
    >
      {/* Left section: Player info, avatar, active turn dot & display mode toggle */}
      <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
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
            title="IA Fairy-Stockfish"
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
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            data-testid={`player-name-${camp}`}
            className={`font-bold tracking-tight text-xs truncate max-w-[100px] sm:max-w-[150px] ${
              isRed
                ? 'text-red-700 dark:text-red-300'
                : 'text-slate-800 dark:text-slate-100'
            }`}
            title={displayName}
          >
            {displayName}
          </span>
          {eloDisplay && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono flex-shrink-0">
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
        {isActiveTurn && !clock && (
          player?.isBot && player?.isThinking ? (
            <span
              data-testid={`active-turn-badge-${camp}`}
              className="text-[9px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 animate-pulse flex items-center gap-1 shadow-xs flex-shrink-0"
            >
              <Cpu className="w-2.5 h-2.5 animate-spin text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">{t('ui.common.thinking')}</span>
            </span>
          ) : (
            <span
              data-testid={`active-turn-badge-${camp}`}
              className="text-[9px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 animate-pulse flex-shrink-0"
            >
              {t('playerRow.toMove')}
            </span>
          )
        )}

        {/* Clock Timer */}
        {clock && (
          <div
            data-testid={`clock-${camp}`}
            data-active={clock.active}
            data-flagged={clock.flagged}
            title={isActiveTurn && player?.isBot && player?.isThinking ? t('ui.common.thinking') : undefined}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-xs sm:text-sm font-extrabold tabular-nums transition-all shadow-xs flex-shrink-0 ${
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
              aria-label={`Temps restant des ${camp.toLowerCase() === 'red' ? 'rouges' : 'noirs'}`}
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

      {/* Middle section: Captured pieces token list */}
      <div
        data-testid={`captured-pieces-list-${position}`}
        className="flex items-center gap-1.5 px-2 flex-nowrap"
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
          <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
            {emptyText}
          </span>
        )}
      </div>

      {/* Right section: Material differential badge */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {hasAdvantage && advantageValue > 0 ? (
          <div
            data-testid={`material-diff-${camp}`}
            title={formattedAdvantage ?? defaultAdvantageText}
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
            {totalPiecesCount} {totalPiecesCount > 1 ? 'pcs' : 'pc'}
          </span>
        ) : null}
      </div>
    </div>
  );
};
