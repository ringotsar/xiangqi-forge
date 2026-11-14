/**
 * Displays cached position evaluations along the game's move history.
 *
 * @remarks
 * Evaluation collection belongs to the engine-analysis hook; this component only
 * renders the supplied history and navigation callbacks.
 *
 * @packageDocumentation
 */
import React, { useMemo } from 'react';
import { useI18n } from '../i18n';

interface EvaluationGraphProps {
  evaluations: (number | null)[]; // Centipawns / 100 for each ply (0 = start, 1..n moves)
  currentPly: number;
  totalPlies: number;
  onSelectPly: (ply: number) => void;
}

/** Plots cached engine evaluations across the game's move history. */
export const EvaluationGraph: React.FC<EvaluationGraphProps> = ({
  evaluations,
  currentPly,
  totalPlies,
  onSelectPly,
}) => {
  const { t } = useI18n();
  const height = 70;
  const width = 360;
  const paddingX = 12;
  const paddingY = 8;

  // Max clamp score in pawns (e.g. +/- 6.0 pawns)
  const maxCap = 6.0;

  // Generate SVG path points
  const points = useMemo(() => {
    if (totalPlies === 0) return [];

    const effectivePlies = Math.max(totalPlies, evaluations.length - 1);
    const stepX = (width - paddingX * 2) / Math.max(1, effectivePlies);
    const midY = height / 2;
    const innerH = (height - paddingY * 2) / 2;

    const pts: { x: number; y: number; ply: number; val: number }[] = [];

    for (let p = 0; p <= effectivePlies; p++) {
      const val = evaluations[p] ?? 0;
      const clampedVal = Math.max(-maxCap, Math.min(maxCap, val));
      const x = paddingX + p * stepX;
      // Positive val (Red advantage) goes upwards (smaller y)
      const y = midY - (clampedVal / maxCap) * innerH;
      pts.push({ x, y, ply: p, val });
    }

    return pts;
  }, [evaluations, totalPlies, width, height, paddingX, paddingY, maxCap]);

  // Construct SVG path string
  const linePath = useMemo(() => {
    if (points.length < 2) return '';
    return points.reduce((acc, pt, idx) => {
      return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
    }, '');
  }, [points]);

  // Filled area path
  const areaPath = useMemo(() => {
    if (points.length < 2) return '';
    const midY = height / 2;
    const first = points[0]!;
    const last = points[points.length - 1]!;
    return `${linePath} L ${last.x} ${midY} L ${first.x} ${midY} Z`;
  }, [linePath, points, height]);

  // Current ply indicator X coordinate
  const currentIndicatorX = useMemo(() => {
    if (totalPlies === 0) return paddingX;
    const effectivePlies = Math.max(totalPlies, evaluations.length - 1);
    const stepX = (width - paddingX * 2) / Math.max(1, effectivePlies);
    return paddingX + currentPly * stepX;
  }, [currentPly, totalPlies, evaluations.length, width, paddingX]);

  return (
    <div
      data-testid="evaluation-graph"
      data-evaluations={JSON.stringify(evaluations)}
      className="w-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg p-2 flex flex-col gap-1 shadow-xs dark:shadow-md transition-colors"
    >
      <div className="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 font-medium px-1">
        <span>{t('evaluation.graphTitle', "Évolution de l'évaluation")}</span>
        <span className="font-mono text-slate-700 dark:text-slate-300">
          {t('evaluation.moveLabel', 'Coup')} {Math.ceil(currentPly / 2)} / {Math.ceil(totalPlies / 2)}
        </span>
      </div>

      <div className="relative w-full overflow-hidden cursor-crosshair">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-16 rounded bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 transition-colors"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const ratio = (clickX - paddingX) / (width - paddingX * 2);
            const effectivePlies = Math.max(totalPlies, evaluations.length - 1);
            const targetPly = Math.round(Math.max(0, Math.min(effectivePlies, ratio * effectivePlies)));
            onSelectPly(targetPly);
          }}
        >
          <defs>
            <linearGradient id="evalAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(220, 38, 38, 0.4)" />
              <stop offset="50%" stopColor="rgba(220, 38, 38, 0.05)" />
              <stop offset="50%" stopColor="rgba(59, 130, 246, 0.05)" />
              <stop offset="100%" stopColor="rgba(59, 130, 246, 0.4)" />
            </linearGradient>
          </defs>

          {/* Zero Axis */}
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            className="stroke-slate-300 dark:stroke-slate-600"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Area Fill */}
          {areaPath && (
            <path d={areaPath} fill="url(#evalAreaGradient)" />
          )}

          {/* Line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              className="stroke-slate-700 dark:stroke-slate-200"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Current Ply Vertical Indicator */}
          <line
            x1={currentIndicatorX}
            y1={2}
            x2={currentIndicatorX}
            y2={height - 2}
            stroke="#0284c7"
            className="dark:stroke-sky-400"
            strokeWidth="2"
            strokeDasharray="2 2"
          />
          <circle
            cx={currentIndicatorX}
            cy={points[currentPly]?.y ?? height / 2}
            r="3.5"
            fill="#0284c7"
            className="dark:fill-sky-400 stroke-white dark:stroke-slate-900"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  );
};
