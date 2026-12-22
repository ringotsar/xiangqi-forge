/**
 * Target move history list prototype (`§6.5.19 #comp-tableau`).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

const MOVE_ROWS = [
  {
    row: 1,
    num: '1.',
    red: { ply: 1, notation: 'C2.5', label: '1. C2.5 (Rouge)' },
    black: { ply: 2, notation: 'H8+7', label: '1… H8+7 (Noir)' },
  },
  {
    row: 2,
    num: '2.',
    red: { ply: 3, notation: 'H2+3', label: '2. H2+3 (Rouge)' },
    black: { ply: 4, notation: 'R9+1', label: '2… R9+1 (Noir)' },
  },
  {
    row: 3,
    num: '3.',
    red: { ply: 5, notation: 'P7+1', label: '3. P7+1 (Rouge)' },
    black: { ply: 6, notation: 'C8=5', label: '3… C8=5 (Noir)' },
  },
] as const;

/** Renders the target accessible `role="list"` move history table. */
export const MoveTableDemo: React.FC = () => {
  const [selectedPly, setSelectedPly] = useState(1);
  const selectedLabel =
    MOVE_ROWS.flatMap((row) => [row.red, row.black]).find((move) => move.ply === selectedPly)
      ?.label ?? '1. C2.5 (Rouge)';

  return (
    <>
      <div className="demo-table-shell">
        <div className="demo-row-list-head" aria-hidden="true">
          <span>#</span>
          <span>Rouge</span>
          <span>Noir</span>
        </div>
        <div
          className="demo-row-list"
          id="demo-component-table"
          role="list"
          aria-label="Extrait d'historique des coups"
        >
          {MOVE_ROWS.map((item) => {
            const isCurrentRow = item.red.ply === selectedPly || item.black.ply === selectedPly;
            return (
              <div
                key={item.row}
                className="demo-row"
                role="listitem"
                data-row={item.row}
                data-current={isCurrentRow ? 'true' : undefined}
              >
                <span className="demo-move-num">{item.num}</span>
                {[item.red, item.black].map((move) => (
                  <button
                    key={move.ply}
                    type="button"
                    className="demo-move-btn"
                    data-ply={move.ply}
                    data-move-label={move.label}
                    aria-current={selectedPly === move.ply ? 'step' : undefined}
                    onClick={() => setSelectedPly(move.ply)}
                  >
                    <span className="demo-move-notation">{move.notation}</span>
                    <span className="demo-row-mark" aria-hidden="true">
                      ✓
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <span className="small" role="status" id="demo-component-table-status">
        Coup sélectionné : {selectedLabel}.
      </span>
    </>
  );
};
