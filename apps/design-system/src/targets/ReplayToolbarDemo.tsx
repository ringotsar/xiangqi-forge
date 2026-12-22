/**
 * Target icon replay toolbar prototype (`§6.5.20 #comp-barre-outils`).
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const MAX_PLY = 4;

/** Renders the accessible `role="toolbar"` replay transport prototype. */
export const ReplayToolbarDemo: React.FC = () => {
  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const [tooltipHovered, setTooltipHovered] = useState(false);
  const [tipFocused, setTipFocused] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);

  const tipOpen = (buttonHovered || tooltipHovered || tipFocused) && !tipDismissed;
  useEffect(() => {
    if (!tipOpen) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setTipDismissed(true);
        // Hidden (`display: none`) tooltips do not emit `mouseleave` in browsers.
        setTooltipHovered(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tipOpen]);

  // Attach hover/focus handlers per button (not bubbling `pointerover` on the toolbar) so
  // moving inside a button after Escape never reopens its tooltip.
  const buttonTooltipHandlers = {
    onMouseEnter: (): void => {
      setTipDismissed(false);
      setButtonHovered(true);
    },
    onMouseLeave: (): void => {
      setButtonHovered(false);
    },
    onFocus: (): void => {
      setTipDismissed(false);
      setTipFocused(true);
    },
    onBlur: (): void => {
      setTipFocused(false);
    },
  };

  // Hovering the tooltip itself keeps the Escape listener active without clearing dismissal.
  const tooltipHoverHandlers = {
    onMouseEnter: (): void => setTooltipHovered(true),
    onMouseLeave: (): void => setTooltipHovered(false),
  };

  const atStart = ply === 0;
  const atEnd = ply === MAX_PLY;
  const navigateTo = (nextPly: number): void => {
    setPly(nextPly);
    setPlaying(false);
    // Disabled buttons never emit mouseleave/blur in browsers; clear hover/focus when
    // hitting a boundary so the window Escape listener does not remain attached.
    if (nextPly === 0 || nextPly === MAX_PLY) {
      setButtonHovered(false);
      setTooltipHovered(false);
      setTipFocused(false);
    }
  };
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
      >
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-first"
            aria-label="Premier coup"
            aria-describedby={tipDismissed ? undefined : 'demo-toolbar-tip-first'}
            disabled={atStart}
            {...buttonTooltipHandlers}
            onClick={() => navigateTo(0)}
          >
            <ChevronFirst aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-first"
            {...tooltipHoverHandlers}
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
            aria-describedby={tipDismissed ? undefined : 'demo-toolbar-tip-prev'}
            disabled={atStart}
            {...buttonTooltipHandlers}
            onClick={() => navigateTo(Math.max(0, ply - 1))}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-prev"
            {...tooltipHoverHandlers}
          >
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
            aria-describedby={tipDismissed ? undefined : 'demo-toolbar-tip-play'}
            {...buttonTooltipHandlers}
            onClick={() => setPlaying((prev) => !prev)}
          >
            <Play className="demo-toolbar-icon-play" aria-hidden="true" />
            <Pause className="demo-toolbar-icon-pause" aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-play"
            {...tooltipHoverHandlers}
          >
            Lecture / pause (Espace)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-next"
            aria-label="Coup suivant"
            aria-describedby={tipDismissed ? undefined : 'demo-toolbar-tip-next'}
            disabled={atEnd}
            {...buttonTooltipHandlers}
            onClick={() => navigateTo(Math.min(MAX_PLY, ply + 1))}
          >
            <ChevronRight aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-next"
            {...tooltipHoverHandlers}
          >
            Coup suivant (→)
          </span>
        </span>
        <span className="demo-toolbar-slot">
          <button
            type="button"
            className="demo-toolbar-btn"
            id="demo-toolbar-last"
            aria-label="Dernier coup"
            aria-describedby={tipDismissed ? undefined : 'demo-toolbar-tip-last'}
            disabled={atEnd}
            {...buttonTooltipHandlers}
            onClick={() => navigateTo(MAX_PLY)}
          >
            <ChevronLast aria-hidden="true" />
          </button>
          <span
            className="demo-tooltip demo-toolbar-tip"
            role="tooltip"
            id="demo-toolbar-tip-last"
            {...tooltipHoverHandlers}
          >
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
