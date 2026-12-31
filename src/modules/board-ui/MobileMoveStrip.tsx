import React, { useEffect, useRef } from 'react';
import { ChevronLast, List } from 'lucide-react';
import { Button, IconButton } from '@xiangqi-forge/ui';
import type { PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { useI18n } from '../i18n';
import type { PieceStyleMode } from './types';

const CHIP_CLASS = 'shrink-0 whitespace-nowrap';
const LAST_BUTTON_CLASS =
  'grid h-11 min-w-11 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-surface-card-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-focus-ring';

/**
 * One move chip of the strip.
 *
 * @remarks
 * Memoized like the desktop history rows: the strip lists every ply, but a
 * render driven by the clock tick or an engine update changes only the
 * current chip's `aria-current` highlight. Chips are full-height (44px) `Button`
 * primitives (PMB-04/D3): `primary` on the current ply, `secondary` otherwise.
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
  const moveLabel = (styleMode === 'traditional' ? move.chinese : move.wxf) || rawMove;
  return (
    <Button
      className={CHIP_CLASS}
      variant={isCurrent ? 'primary' : 'secondary'}
      aria-current={isCurrent ? 'step' : undefined}
      onClick={() => onSelectPly(ply)}
    >
      <span>
        {formatNumber(moveNumber)}
        {turn === 'red' ? '. ' : '… '}
        {moveLabel}
      </span>
    </Button>
  );
});

/**
 * One-line history with a separate jump to the head when viewing an earlier position.
 *
 * @remarks
 * Permanent in portrait since PMB-04: no viewport-height gate and no empty
 * state — the strip always reserves its 44px row (start-position chip at zero
 * moves) and the surrounding flex column shrinks the board stage instead.
 * Only the inner track scrolls; the page and board never move. The leading
 * list button (when `onOpenMoveList` is wired) opens the full moves sheet.
 * While `isPaused` (humanVsBot pause) the whole strip is inert: the move
 * history cannot be browsed mid-pause (user report, 2026-12-30).
 */
export function MobileMoveStrip({
  mainLine,
  currentPly,
  styleMode,
  onSelectPly,
  onOpenMoveList,
  isPaused,
}: {
  readonly mainLine: readonly PgnMoveNode[];
  readonly currentPly: number;
  readonly styleMode: PieceStyleMode;
  readonly onSelectPly: (ply: number) => void;
  readonly onOpenMoveList?: (() => void) | undefined;
  readonly isPaused?: boolean | undefined;
}): React.ReactElement {
  const { t } = useI18n();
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
  }, [currentPly, hasMoves]);

  return (
    <nav
      data-testid="mobile-move-strip"
      aria-label={t('ui.board.movesTab')}
      inert={isPaused}
      className="flex min-w-0 shrink-0 items-center gap-1 rounded-xl border border-border-warm bg-surface-card-muted/60 text-text-primary"
    >
      {onOpenMoveList && (
        <IconButton
          variant="neutral"
          aria-label={t('ui.board.movesTab')}
          onClick={onOpenMoveList}
          data-testid="mobile-move-strip-list"
          className="shrink-0"
        >
          <List className="size-4" aria-hidden="true" />
        </IconButton>
      )}
      <div
        ref={strip}
        data-testid="mobile-move-strip-track"
        className="min-w-0 flex-1 flex gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        <Button
          className={CHIP_CLASS}
          data-testid="mobile-move-strip-start"
          variant={currentPly === 0 ? 'primary' : 'secondary'}
          aria-current={currentPly === 0 ? 'step' : undefined}
          onClick={() => onSelectPly(0)}
        >
          <span>{t('moveHistory.startPos')}</span>
        </Button>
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
          className={LAST_BUTTON_CLASS}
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
