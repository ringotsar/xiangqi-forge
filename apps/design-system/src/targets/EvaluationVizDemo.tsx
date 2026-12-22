/**
 * Target evaluation visualization prototype (`§6.5.25 #comp-evaluation`):
 * vertical bar, compact strip, and history graph synchronized in state.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

type EvalSide = 'red' | 'even' | 'black';

const EVAL_STATES: Readonly<
  Record<
    EvalSide,
    {
      readonly chipLabel: string;
      readonly redPct: number;
      readonly score: string;
      readonly move: string;
      readonly depth: string;
      readonly cx: number;
      readonly cy: number;
      readonly barLabel: string;
      readonly graphLabel: string;
      readonly status: string;
    }
  >
> = {
  red: {
    chipLabel: 'Avantage Rouge (+2.4)',
    redPct: 78,
    score: '+2.4',
    move: 'P7+1 · avantage Rouge',
    depth: 'd18',
    cx: 82,
    cy: 14,
    barLabel: "Barre d'évaluation : avantage Rouge +2.4",
    graphLabel: "Graphe d'évaluation sur la partie, curseur sur avantage Rouge +2.4",
    status: 'Avantage Rouge (+2.4) : barre, bande compacte et graphe synchronisés.',
  },
  even: {
    chipLabel: 'Égalité (0.0)',
    redPct: 50,
    score: '0.0',
    move: 'R1=2 · position égale',
    depth: 'd18',
    cx: 116,
    cy: 30,
    barLabel: "Barre d'évaluation : égalité 0.0",
    graphLabel: "Graphe d'évaluation sur la partie, curseur sur égalité 0.0",
    status: 'Égalité (0.0) : barre équilibrée sur la ligne zéro, bande et graphe synchronisés.',
  },
  black: {
    chipLabel: 'Avantage Noir (-2.8)',
    redPct: 20,
    score: '-2.8',
    move: 'C8=5 · avantage Noir',
    depth: 'd19',
    cx: 194,
    cy: 48,
    barLabel: "Barre d'évaluation : avantage Noir -2.8",
    graphLabel: "Graphe d'évaluation sur la partie, curseur sur avantage Noir -2.8",
    status: 'Avantage Noir (-2.8) : barre, bande compacte et graphe synchronisés.',
  },
};

/** Renders synchronized evaluation bar, compact strip, and graph preview. */
export const EvaluationVizDemo: React.FC = () => {
  const [side, setSide] = useState<EvalSide>('red');
  const cfg = EVAL_STATES[side];

  return (
    <>
      <div className="demo-eval-controls" role="group" aria-label="État d'avantage à afficher">
        {(['red', 'even', 'black'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className="state-chip demo-eval-chip"
            data-eval-side={key}
            aria-pressed={side === key}
            onClick={() => setSide(key)}
          >
            {EVAL_STATES[key].chipLabel}
          </button>
        ))}
      </div>
      <div className="demo-eval-preview" id="demo-eval-preview" data-eval-side={side}>
        <div className="demo-eval-bar-col">
          <div className="demo-eval-bar" id="demo-eval-bar" role="img" aria-label={cfg.barLabel}>
            <div
              className="demo-eval-fill-black"
              id="demo-eval-fill-black"
              style={{ height: `${100 - cfg.redPct}%` }}
            />
            <div
              className="demo-eval-fill-red"
              id="demo-eval-fill-red"
              style={{ height: `${cfg.redPct}%` }}
            />
            <div className="demo-eval-zero" aria-hidden="true" />
          </div>
          <span className="demo-eval-bar-pill" id="demo-eval-bar-pill" data-eval-tone={side}>
            {cfg.score}
          </span>
        </div>
        <div className="demo-eval-right">
          <div className="demo-eval-strip" id="demo-eval-strip">
            <span className="demo-eval-badge" id="demo-eval-strip-badge" data-eval-tone={side}>
              {cfg.score}
            </span>
            <span className="demo-eval-move" id="demo-eval-strip-move">
              {cfg.move}
            </span>
            <span className="demo-eval-depth" id="demo-eval-strip-depth">
              {cfg.depth}
            </span>
          </div>
          <div className="demo-eval-graph-box">
            <svg
              className="demo-eval-graph"
              id="demo-eval-graph"
              viewBox="0 0 220 60"
              role="img"
              aria-label={cfg.graphLabel}
            >
              <line
                className="demo-eval-zero-line"
                x1="6"
                y1="30"
                x2="214"
                y2="30"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <path d="M 10 30 L 46 22 L 82 14 L 116 30 Z" fill="rgba(220,38,38,0.24)" />
              <path d="M 116 30 L 154 42 L 194 48 L 210 30 Z" fill="rgba(86,121,156,0.28)" />
              <path
                className="demo-eval-curve"
                d="M 10 30 L 46 22 L 82 14 L 116 30 L 154 42 L 194 48"
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <line
                className="demo-eval-cursor-line"
                id="demo-eval-cursor-line"
                x1={cfg.cx}
                y1="6"
                x2={cfg.cx}
                y2="54"
                strokeWidth="1.5"
              />
              <circle
                className="demo-eval-cursor-dot"
                id="demo-eval-cursor-dot"
                data-eval-tone={side}
                cx={cfg.cx}
                cy={cfg.cy}
                r="4.5"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
      </div>
      <span className="small" role="status" aria-live="polite" id="demo-eval-status">
        {cfg.status}
      </span>
    </>
  );
};
