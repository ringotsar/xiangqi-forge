import React, { useEffect, useRef, useState } from 'react';
import { ChevronLast } from 'lucide-react';
import type { PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { useI18n } from '../i18n';
import type { PieceStyleMode } from './types';

const CHIP =
  'h-11 min-w-11 shrink-0 whitespace-nowrap rounded-lg px-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus-ring aria-[current=step]:bg-red-700 aria-[current=step]:text-white';

/**
 * One move chip of the strip.
 *
 * @remarks
 * Memoized like the desktop history rows: the strip lists every ply, but a
 * render driven by the clock tick or an engine update changes only the
 * current chip's `aria-current` highlight.
 */
const MoveChip = React.memo(function MoveChip({
  node,
  isCurrent,
  styleMode,
  onSelectPly,
}: {
  readonly node: PgnMoveNode;
  readonly isCurrent: boolean;
  readonly styleMode: PieceStyleMode;
  readonly onSelectPly: (ply: number) => void;
}): React.ReactElement {
  const { formatNumber } = useI18n();
  const { ply, moveNumber, turn, move, rawMove } = node;
  return (
    <button
      type="button"
      className={CHIP}
      aria-current={isCurrent ? 'step' : undefined}
      onClick={() => onSelectPly(ply)}
    >
      {formatNumber(moveNumber)}
      {turn === 'red' ? '. ' : '… '}
      {(styleMode === 'traditional' ? move.chinese : move.wxf) || rawMove}
    </button>
  );
});

function hasRoomForMoveStrip(): boolean {
  const viewport = globalThis.window;
  return !!viewport && viewport.innerHeight >= 740 && viewport.innerHeight >= viewport.innerWidth;
}

/** One-line history with a separate jump to the head when viewing an earlier position. */
export function MobileMoveStrip({
  mainLine,
  currentPly,
  styleMode,
  onSelectPly,
}: {
  readonly mainLine: readonly PgnMoveNode[];
  readonly currentPly: number;
  readonly styleMode: PieceStyleMode;
  readonly onSelectPly: (ply: number) => void;
}): React.ReactElement | null {
  const { t } = useI18n();
  const [hasRoom, setHasRoom] = useState(hasRoomForMoveStrip);
  useEffect(() => {
    const sync = () => setHasRoom(hasRoomForMoveStrip());
    window.addEventListener('resize', sync);
    sync();
    return () => window.removeEventListener('resize', sync);
  }, []);
  const strip = useRef<HTMLDivElement>(null);
  const lastPly = mainLine.at(-1)?.ply ?? 0;
  const hasMoves = lastPly > 0;

  useEffect(() => {
    const row = strip.current;
    const active = row?.querySelector('[aria-current="step"]');
    if (!row || !active || row.clientWidth === 0) return;
    const bounds = row.getBoundingClientRect();
    const chip = active.getBoundingClientRect();
    // Scroll only the strip; scrollIntoView can also move the board or the document.
    if (chip.left < bounds.left) row.scrollLeft += chip.left - bounds.left;
    if (chip.right > bounds.right) row.scrollLeft += chip.right - bounds.right;
  }, [currentPly, hasMoves, hasRoom]);

  if (!hasMoves || !hasRoom) return null;

  return (
    <nav
      data-testid="mobile-move-strip"
      aria-label={t('ui.board.movesTab')}
      className="flex min-w-0 shrink-0 items-center gap-1 rounded-xl bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
    >
      <div
        ref={strip}
        data-testid="mobile-move-strip-track"
        className="min-w-0 flex-1 flex gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        <button
          type="button"
          className={CHIP}
          aria-current={currentPly === 0 ? 'step' : undefined}
          onClick={() => onSelectPly(0)}
        >
          {t('moveHistory.startPos')}
        </button>
        {mainLine.map((node) => (
          <MoveChip
            key={node.id}
            node={node}
            isCurrent={currentPly === node.ply}
            styleMode={styleMode}
            onSelectPly={onSelectPly}
          />
        ))}
      </div>
      {currentPly !== lastPly && (
        <button
          type="button"
          className={`${CHIP} grid place-items-center`}
          aria-label={t('gameControls.lastMove')}
          onClick={() => onSelectPly(lastPly)}
          data-testid="mobile-move-strip-last"
        >
          <ChevronLast className="size-4" aria-hidden="true" />
        </button>
      )}
    </nav>
  );
}
