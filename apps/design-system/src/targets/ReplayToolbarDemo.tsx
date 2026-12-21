/**
 * Target icon replay toolbar prototype (`§6.5.20 #comp-barre-outils`).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const MAX_PLY = 4;

/** Renders the accessible `role="toolbar"` replay transport prototype. */
export const ReplayToolbarDemo: React.FC = () => {
  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);

  const atStart = ply === 0;
  const atEnd = ply === MAX_PLY;
  const statusText = playing
    ? `Demi-coup ${ply} / ${MAX_PLY} — lecture en cours.`
    : atStart
      ? `Demi-coup 0 / ${MAX_PLY} — début atteint (Premier et Précédent indisponibles).`
      : atEnd
        ? `Demi-coup ${MAX_PLY} / ${MAX_PLY} — fin atteinte (Suivant et Dernier indisponibles).`
        : `Demi-coup ${ply} / ${MAX_PLY} — navigation active.`;

  return (
    <>
      <div
        className={`demo-toolbar${tipDismissed ? ' tip-dismissed' : ''}`}
        id="demo-component-toolbar"
        role="toolbar"
        aria-label="Transport de relecture"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setTipDismissed(true);
        }}
        onFocus={() => setTipDismissed(false)}
        onPointerOver={() => setTipDismissed(false)}
      >
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-first"
            aria-label="Premier coup"
            aria-describedby="demo-toolbar-tip-first"
            disabled={atStart}
            onClick={() => {
              setPly(0);
              setPlaying(false);
            }}
          >
            <ChevronFirst aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-first"
          >
            Premier coup (↑)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-prev"
            aria-label="Coup précédent"
            aria-describedby="demo-toolbar-tip-prev"
            disabled={atStart}
            onClick={() => {
              setPly((prev) => Math.max(0, prev - 1));
              setPlaying(false);
            }}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span className="demo-tooltip demo-toolbar-tip" role="tooltip" id="demo-toolbar-tip-prev">
            Coup précédent (←)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn demo-toolbar-btn-play"
            id="demo-toolbar-play"
            aria-label={playing ? 'Mettre en pause' : 'Lire la partie'}
            aria-pressed={playing}
            aria-describedby="demo-toolbar-tip-play"
            onClick={() => setPlaying((prev) => !prev)}
          >
            <Play className="demo-toolbar-icon-play" aria-hidden="true" />
            <Pause className="demo-toolbar-icon-pause" aria-hidden="true" />
          </button>
          <span className="demo-tooltip demo-toolbar-tip" role="tooltip" id="demo-toolbar-tip-play">
            Lecture / pause (Espace)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-next"
            aria-label="Coup suivant"
            aria-describedby="demo-toolbar-tip-next"
            disabled={atEnd}
            onClick={() => {
              setPly((prev) => Math.min(MAX_PLY, prev + 1));
              setPlaying(false);
            }}
          >
            <ChevronRight aria-hidden="true" />
          </button>
          <span className="demo-tooltip demo-toolbar-tip" role="tooltip" id="demo-toolbar-tip-next">
            Coup suivant (→)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-last"
            aria-label="Dernier coup"
            aria-describedby="demo-toolbar-tip-last"
            disabled={atEnd}
            onClick={() => {
              setPly(MAX_PLY);
              setPlaying(false);
            }}
          >
            <ChevronLast aria-hidden="true" />
          </button>
          <span className="demo-tooltip demo-toolbar-tip" role="tooltip" id="demo-toolbar-tip-last">
            Dernier coup (↓)
          </span>
        </span>
      </div>
      <span className="small" role="status" id="demo-component-toolbar-status">
        {statusText}
      </span>
    </>
  );
};
