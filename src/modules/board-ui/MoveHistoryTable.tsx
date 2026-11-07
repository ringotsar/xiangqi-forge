import React, { useEffect, useRef } from 'react';
import { PgnMoveNode } from '../pgn-parser/types';
import { PieceStyleMode } from './types';
import { useI18n } from '../i18n';

interface MoveHistoryTableProps {
  mainLine: PgnMoveNode[];
  currentPly: number; // 0 = start position, 1 = move 1 Red, 2 = move 1 Black...
  styleMode: PieceStyleMode;
  onSelectPly: (ply: number) => void;
  onSelectNode?: (node: PgnMoveNode) => void;
}

function getNagColorClass(nagStr: string): string {
  if (nagStr.includes('??')) return 'text-red-600 dark:text-red-400 font-extrabold';
  if (nagStr.includes('?')) return 'text-orange-500 dark:text-orange-400 font-bold';
  if (nagStr.includes('?!')) return 'text-amber-500 dark:text-amber-400 font-bold';
  if (nagStr.includes('!!')) return 'text-cyan-500 dark:text-cyan-400 font-extrabold';
  if (nagStr.includes('★') || nagStr.includes('!')) return 'text-emerald-500 dark:text-emerald-400 font-bold';
  return 'text-amber-500 dark:text-amber-400 font-bold';
}

export const MoveHistoryTable: React.FC<MoveHistoryTableProps> = ({
  mainLine,
  currentPly,
  styleMode,
  onSelectPly,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLDivElement | null>(null);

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
    <div
      ref={containerRef}
      data-testid="move-history-table"
      className="flex-1 overflow-y-auto max-h-[380px] bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-1 divide-y divide-slate-100 dark:divide-slate-800/60 text-sm shadow-inner transition-colors"
    >
      {/* Starting Position Row */}
      <div
        ref={currentPly === 0 ? activeRowRef : null}
        data-testid="move-history-start-pos"
        onClick={() => onSelectPly(0)}
        className={`px-3 py-1.5 flex items-center justify-between text-xs cursor-pointer rounded transition-colors ${
          currentPly === 0
            ? 'bg-blue-100 dark:bg-blue-600/30 text-blue-800 dark:text-blue-300 font-semibold border-l-2 border-blue-600 dark:border-blue-500'
            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <span>{t('moveHistory.startPos', 'Position de départ')}</span>
        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">ply 0</span>
      </div>

      {movePairs.map((pair) => {
        const isRedActive = pair.red && pair.red.ply === currentPly;
        const isBlackActive = pair.black && pair.black.ply === currentPly;

        const redText = pair.red
          ? styleMode === 'traditional'
            ? pair.red.move.chinese
            : pair.red.move.wxf
          : '';

        const blackText = pair.black
          ? styleMode === 'traditional'
            ? pair.black.move.chinese
            : pair.black.move.wxf
          : '';

        return (
          <div
            key={`move_pair_${pair.moveNumber}`}
            data-testid={`move-pair-${pair.moveNumber}`}
            ref={isRedActive || isBlackActive ? activeRowRef : null}
            className="flex flex-col py-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/25 transition-colors"
          >
            <div className="flex items-center px-2 py-1 gap-2">
              {/* Move Number */}
              <span className="w-8 font-mono text-xs text-slate-400 dark:text-slate-500 text-right select-none">
                {pair.moveNumber}.
              </span>

              {/* Red Move */}
              <div
                {...(pair.red ? { 'data-testid': `move-red-${pair.moveNumber}` } : {})}
                onClick={() => pair.red && onSelectPly(pair.red.ply)}
                className={`flex-1 px-2 py-1 rounded cursor-pointer transition-all flex items-center justify-between ${
                  isRedActive
                    ? 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-200 font-semibold border border-red-300 dark:border-red-700/60 shadow-xs'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className={styleMode === 'traditional' ? 'font-chinese' : 'font-mono'}>
                  {redText}
                </span>
                {pair.red?.nags.length ? (
                  <span className={`text-xs ml-1 ${getNagColorClass(pair.red.nags.join(''))}`}>
                    {pair.red.nags.join('')}
                  </span>
                ) : null}
              </div>

              {/* Black Move */}
              <div
                {...(pair.black ? { 'data-testid': `move-black-${pair.moveNumber}` } : {})}
                onClick={() => pair.black && onSelectPly(pair.black.ply)}
                className={`flex-1 px-2 py-1 rounded cursor-pointer transition-all flex items-center justify-between ${
                  isBlackActive
                    ? 'bg-sky-100 dark:bg-slate-800 text-sky-900 dark:text-sky-200 font-semibold border border-sky-300 dark:border-sky-600/60 shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className={styleMode === 'traditional' ? 'font-chinese' : 'font-mono'}>
                  {blackText}
                </span>
                {pair.black?.nags.length ? (
                  <span className={`text-xs ml-1 ${getNagColorClass(pair.black.nags.join(''))}`}>
                    {pair.black.nags.join('')}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Red Comment */}
            {pair.red?.comment && (
              <div className="mx-10 my-0.5 px-2 py-1 rounded bg-amber-50 dark:bg-slate-950/60 border-l-2 border-amber-500 dark:border-amber-600/80 text-xs text-amber-800 dark:text-amber-200/90 italic">
                {pair.red.comment}
              </div>
            )}

            {/* Black Comment */}
            {pair.black?.comment && (
              <div className="mx-10 my-0.5 px-2 py-1 rounded bg-sky-50 dark:bg-slate-950/60 border-l-2 border-sky-500 dark:border-sky-600/80 text-xs text-sky-800 dark:text-sky-200/90 italic">
                {pair.black.comment}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
