/**
 * Renders the game's move history and selection controls.
 *
 * @remarks
 * The table receives parsed moves and delegates navigation and annotation
 * updates; it does not parse PGN or apply moves.
 *
 * @packageDocumentation
 */
import React, { useEffect, useRef } from 'react';
import { PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { PieceStyleMode } from './types';
import { useI18n } from '../i18n';
import { X, Tag } from 'lucide-react';
import { BLACK_PLAYER_COLOR } from '@xiangqi-forge/ui';

/** Data and actions required to display and navigate the move list. */
export interface MoveHistoryTableProps {
  mainLine: PgnMoveNode[];
  currentPly: number; // 0 = start position, 1 = move 1 Red, 2 = move 1 Black...
  styleMode: PieceStyleMode;
  onSelectPly: (ply: number) => void;
  onSelectNode?: (node: PgnMoveNode) => void;
  onAnnotateMove?: (ply: number, glyph: string | null) => void;
}

/** Returns the CSS class used to color a recognized move annotation glyph. */
export function getNagColorClass(nagStr: string): string {
  if (nagStr.includes('??')) return 'text-red-600 dark:text-red-400 font-extrabold';
  if (nagStr.includes('?!')) return 'text-amber-500 dark:text-amber-400 font-bold';
  if (nagStr.includes('!?')) return 'text-blue-500 dark:text-blue-400 font-bold';
  if (nagStr.includes('?')) return 'text-orange-500 dark:text-orange-400 font-bold';
  if (nagStr.includes('!!')) return 'text-cyan-500 dark:text-cyan-400 font-extrabold';
  if (nagStr.includes('★') || nagStr.includes('!'))
    return 'text-emerald-500 dark:text-emerald-400 font-bold';
  return 'text-amber-500 dark:text-amber-400 font-bold';
}

/** Resolves a move annotation glyph to its color and localized description. */
export function getNagInfo(
  nagStr: string,
  translate: (path: string) => string,
): {
  color: string;
  bg: string;
  border: string;
  title: string;
} {
  if (nagStr.includes('??')) {
    return {
      color: 'text-red-700 dark:text-red-300 font-black',
      bg: 'bg-red-100 dark:bg-red-950/80',
      border: 'border-red-300 dark:border-red-700',
      title: translate('ui.review.blunderGlyphTooltip'),
    };
  }
  if (nagStr.includes('?!')) {
    return {
      color: 'text-amber-700 dark:text-amber-300 font-bold',
      bg: 'bg-amber-100 dark:bg-amber-950/80',
      border: 'border-amber-300 dark:border-amber-700',
      title: translate('ui.review.inaccuracyGlyphTooltip'),
    };
  }
  if (nagStr.includes('!?')) {
    return {
      color: 'text-blue-700 dark:text-blue-300 font-bold',
      bg: 'bg-blue-100 dark:bg-blue-950/80',
      border: 'border-blue-300 dark:border-blue-700',
      title: translate('ui.review.interesting'),
    };
  }
  if (nagStr.includes('?')) {
    return {
      color: 'text-orange-700 dark:text-orange-300 font-bold',
      bg: 'bg-orange-100 dark:bg-orange-950/80',
      border: 'border-orange-300 dark:border-orange-700',
      title: translate('ui.review.mistakeGlyphTooltip'),
    };
  }
  if (nagStr.includes('!!')) {
    return {
      color: 'text-cyan-700 dark:text-cyan-300 font-black',
      bg: 'bg-cyan-100 dark:bg-cyan-950/80',
      border: 'border-cyan-300 dark:border-cyan-700',
      title: translate('ui.review.brilliantGlyphTooltip'),
    };
  }
  if (nagStr.includes('!') || nagStr.includes('★')) {
    return {
      color: 'text-emerald-700 dark:text-emerald-300 font-black',
      bg: 'bg-emerald-100 dark:bg-emerald-950/80',
      border: 'border-emerald-300 dark:border-emerald-700',
      title: translate('ui.review.bestGlyphTooltip'),
    };
  }
  return {
    color: 'text-slate-700 dark:text-slate-300 font-bold',
    bg: 'bg-slate-100 dark:bg-slate-800',
    border: 'border-slate-300 dark:border-slate-700',
    title: nagStr,
  };
}

/** Props of one rendered move pair; see {@link MoveHistoryRow}. */
interface MoveHistoryRowProps {
  pair: { moveNumber: number; red?: PgnMoveNode; black?: PgnMoveNode };
  isRedActive: boolean;
  isBlackActive: boolean;
  styleMode: PieceStyleMode;
  onSelectPly: (ply: number) => void;
  /** Stable callback ref, attached only while this row holds the active ply. */
  rowRef?: ((node: HTMLDivElement | null) => void) | undefined;
}

/**
 * One move pair of the history list.
 *
 * @remarks
 * Memoized: a long game renders over a hundred rows, yet a render driven by
 * the clock tick or an engine update changes at most the active row's
 * highlight. The pair wrappers are rebuilt whenever mainLine identity changes
 * (every move played), so the comparison compares the red/black node
 * references themselves: unchanged pairs keep their rendered DOM instead of
 * rebuilding every button per tick or per move.
 */
const MoveHistoryRow = React.memo(
  function MoveHistoryRow({
    pair,
    isRedActive,
    isBlackActive,
    styleMode,
    onSelectPly,
    rowRef,
  }: MoveHistoryRowProps) {
    const { t } = useI18n();
    const { red, black, moveNumber } = pair;
    const redText = red ? (styleMode === 'traditional' ? red.move.chinese : red.move.wxf) : '';

    const blackText = black
      ? styleMode === 'traditional'
        ? black.move.chinese
        : black.move.wxf
      : '';

    const redNagInfo = red && red.nags.length ? getNagInfo(red.nags.join(''), t) : null;
    const blackNagInfo = black && black.nags.length ? getNagInfo(black.nags.join(''), t) : null;

    return (
      <div
        data-testid={`move-pair-${moveNumber}`}
        ref={rowRef}
        className="flex flex-col py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/25 transition-colors"
      >
        <div className="flex items-center px-2 py-1 gap-2">
          {/* Move Number */}
          <span className="w-8 font-mono text-xs text-slate-600 dark:text-slate-400 text-right select-none">
            {moveNumber}.
          </span>

          {/* Red Move */}
          {red ? (
            <button
              type="button"
              data-testid={`move-red-${moveNumber}`}
              onClick={() => onSelectPly(red.ply)}
              className={`flex-1 px-2 py-1 rounded border cursor-pointer transition-all flex items-center justify-between text-left ${
                isRedActive
                  ? 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-200 font-semibold border-red-300 dark:border-red-700/60 shadow-xs'
                  : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className={styleMode === 'traditional' ? 'font-chinese' : 'font-mono'}>
                {redText}
              </span>
              {red.nags.length && redNagInfo ? (
                <span
                  title={redNagInfo.title}
                  className={`text-xs ml-1 px-1.5 py-0.2 rounded border font-mono font-black ${redNagInfo.color} ${redNagInfo.bg} ${redNagInfo.border} shadow-2xs`}
                >
                  {red.nags.join('')}
                </span>
              ) : null}
            </button>
          ) : (
            <div className="flex-1 px-2 py-1" />
          )}

          {/* Black Move */}
          {black ? (
            <button
              type="button"
              data-testid={`move-black-${moveNumber}`}
              onClick={() => onSelectPly(black.ply)}
              style={isBlackActive ? BLACK_PLAYER_COLOR.activeStyle : undefined}
              className={`flex-1 px-2 py-1 rounded border cursor-pointer transition-all flex items-center justify-between text-left ${
                isBlackActive
                  ? 'text-slate-900 dark:text-slate-100 font-semibold shadow-xs'
                  : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className={styleMode === 'traditional' ? 'font-chinese' : 'font-mono'}>
                {blackText}
              </span>
              {black.nags.length && blackNagInfo ? (
                <span
                  title={blackNagInfo.title}
                  className={`text-xs ml-1 px-1.5 py-0.2 rounded border font-mono font-black ${blackNagInfo.color} ${blackNagInfo.bg} ${blackNagInfo.border} shadow-2xs`}
                >
                  {black.nags.join('')}
                </span>
              ) : null}
            </button>
          ) : (
            <div className="flex-1 px-2 py-1" />
          )}
        </div>

        {/* Red Comment */}
        {pair.red?.comment && (
          <div className="mx-10 my-0.5 px-2 py-1 rounded bg-amber-50 dark:bg-slate-950/60 border-l-2 border-amber-500 dark:border-amber-600/80 text-xs text-amber-800 dark:text-amber-200/90 italic">
            {pair.red.comment}
          </div>
        )}

        {/* Black Comment */}
        {pair.black?.comment && (
          <div
            style={BLACK_PLAYER_COLOR.commentStyle}
            className="mx-10 my-0.5 px-2 py-1 rounded border-l-2 text-xs text-slate-800 dark:text-slate-200/90 italic"
          >
            {pair.black.comment}
          </div>
        )}
      </div>
    );
  },
  (prev, next) =>
    prev.pair.red === next.pair.red &&
    prev.pair.black === next.pair.black &&
    prev.pair.moveNumber === next.pair.moveNumber &&
    prev.isRedActive === next.isRedActive &&
    prev.isBlackActive === next.isBlackActive &&
    prev.styleMode === next.styleMode &&
    prev.onSelectPly === next.onSelectPly &&
    prev.rowRef === next.rowRef,
);

/** Displays the main-line moves and supports selecting a ply for review. */
export const MoveHistoryTable: React.FC<MoveHistoryTableProps> = ({
  mainLine,
  currentPly,
  styleMode,
  onSelectPly,
  onAnnotateMove,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLElement | null>(null);
  const setActiveRow = React.useCallback((node: HTMLDivElement | null) => {
    activeRowRef.current = node;
  }, []);

  // Auto-scroll strictly inside the container to keep active move visible,
  // without calling scrollIntoView which causes the browser window/IHM to scroll.
  useEffect(() => {
    const container = containerRef.current;
    const activeRow = activeRowRef.current;
    if (!container || !activeRow || typeof container.getBoundingClientRect !== 'function') return;

    const containerRect = container.getBoundingClientRect();
    const rowRect = activeRow.getBoundingClientRect();

    if (rowRect.top < containerRect.top) {
      container.scrollTop -= Math.ceil(containerRect.top - rowRect.top);
    } else if (rowRect.bottom > containerRect.bottom) {
      container.scrollTop += Math.ceil(rowRect.bottom - containerRect.bottom);
    }
  }, [currentPly]);

  // Group moves into pairs (Red, Black) by full move number
  const movePairs = React.useMemo(() => {
    const pairs: {
      moveNumber: number;
      red?: PgnMoveNode;
      black?: PgnMoveNode;
    }[] = [];

    for (const node of mainLine) {
      const idx = node.moveNumber - 1;
      if (!pairs[idx]) {
        pairs[idx] = { moveNumber: node.moveNumber };
      }
      if (node.turn === 'red') {
        pairs[idx]!.red = node;
      } else {
        pairs[idx]!.black = node;
      }
    }

    return pairs.filter(Boolean);
  }, [mainLine]);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg shadow-inner transition-colors">
      <div
        ref={containerRef}
        data-testid="move-history-table"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-h-[42dvh] p-1 divide-y divide-slate-100 dark:divide-slate-800/60 text-sm"
      >
        {/* Starting Position Row */}
        <button
          type="button"
          ref={
            currentPly === 0
              ? (node) => {
                  activeRowRef.current = node;
                }
              : null
          }
          data-testid="move-history-start-pos"
          onClick={() => onSelectPly(0)}
          className={`w-full px-3 py-1.5 flex items-center justify-between text-xs cursor-pointer rounded border-l-2 transition-colors text-left ${
            currentPly === 0
              ? 'bg-blue-100 dark:bg-blue-600/30 text-blue-800 dark:text-blue-300 font-semibold border-blue-600 dark:border-blue-500'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <span>{t('moveHistory.startPos')}</span>
          <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">ply 0</span>
        </button>

        {movePairs.map((pair) => (
          <MoveHistoryRow
            key={`move_pair_${pair.moveNumber}`}
            pair={pair}
            isRedActive={pair.red ? pair.red.ply === currentPly : false}
            isBlackActive={pair.black ? pair.black.ply === currentPly : false}
            styleMode={styleMode}
            onSelectPly={onSelectPly}
            rowRef={
              pair.red?.ply === currentPly || pair.black?.ply === currentPly
                ? setActiveRow
                : undefined
            }
          />
        ))}
      </div>

      {/* Interactive Move Annotation Bar */}
      {onAnnotateMove && currentPly > 0 && (
        <div
          data-testid="annotation-toolbar"
          className="p-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/80 flex flex-wrap items-center justify-between gap-1.5 text-xs transition-colors"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
            <Tag className="w-3.5 h-3.5 text-blue-500" />
            <span>
              {t('ui.review.glyphsForMove')} {currentPly} :
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* ! : Meilleur coup / coup précis */}
            <button
              onClick={() => onAnnotateMove(currentPly, '!')}
              title={t('ui.review.bestGlyphTooltip')}
              data-testid="btn-glyph-best"
              className="px-2 py-0.5 rounded font-mono font-black text-xs bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/80 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 transition-transform active:scale-95 shadow-2xs"
            >
              !
            </button>

            {/* ?! : Imprécision / douteux */}
            <button
              onClick={() => onAnnotateMove(currentPly, '?!')}
              title={t('ui.review.inaccuracyGlyphTooltip')}
              data-testid="btn-glyph-inaccuracy"
              className="px-2 py-0.5 rounded font-mono font-black text-xs bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/80 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 transition-transform active:scale-95 shadow-2xs"
            >
              ?!
            </button>

            {/* ? : Erreur */}
            <button
              onClick={() => onAnnotateMove(currentPly, '?')}
              title={t('ui.review.mistakeGlyphTooltip')}
              data-testid="btn-glyph-mistake"
              className="px-2 py-0.5 rounded font-mono font-black text-xs bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/80 dark:hover:bg-orange-900 text-orange-800 dark:text-orange-200 border border-orange-300 dark:border-orange-700 transition-transform active:scale-95 shadow-2xs"
            >
              ?
            </button>

            {/* ?? : Gaffe */}
            <button
              onClick={() => onAnnotateMove(currentPly, '??')}
              title={t('ui.review.blunderGlyphTooltip')}
              data-testid="btn-glyph-blunder"
              className="px-2 py-0.5 rounded font-mono font-black text-xs bg-red-100 hover:bg-red-200 dark:bg-red-950/80 dark:hover:bg-red-900 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-700 transition-transform active:scale-95 shadow-2xs"
            >
              ??
            </button>

            {/* !! : Brillant */}
            <button
              onClick={() => onAnnotateMove(currentPly, '!!')}
              title={t('ui.review.brilliantGlyphTooltip')}
              data-testid="btn-glyph-brilliant"
              className="px-2 py-0.5 rounded font-mono font-black text-xs bg-cyan-100 hover:bg-cyan-200 dark:bg-cyan-950/80 dark:hover:bg-cyan-900 text-cyan-800 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-700 transition-transform active:scale-95 shadow-2xs"
            >
              !!
            </button>

            {/* Clear Glyph */}
            <button
              onClick={() => onAnnotateMove(currentPly, null)}
              title={t('ui.review.clearGlyph')}
              data-testid="btn-glyph-clear"
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
