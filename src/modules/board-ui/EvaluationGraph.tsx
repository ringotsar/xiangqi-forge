/**
 * Displays cached position evaluations along the game's move history.
 *
 * @remarks
 * Evaluation collection belongs to the engine-analysis hook; this component only
 * renders the supplied history and navigation callbacks.
 *
 * @packageDocumentation
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { EVALUATION_GRAPH_GRADIENT } from './constants';
import { BLACK_PLAYER_COLOR, RED_PLAYER_COLOR } from '@xiangqi-forge/ui';

interface EvaluationGraphProps {
  /** Centipawns / 100 for each ply (0 = start, 1..n moves). Unevaluated positions are null. */
  evaluations: (number | null)[];
  currentPly: number;
  totalPlies: number;
  onSelectPly: (ply: number) => void;
}

interface EvaluationPoint {
  readonly x: number;
  readonly y: number;
  readonly ply: number;
  readonly val: number;
}

/** Plots cached engine evaluations across the game's move history. */
export const EvaluationGraph: React.FC<EvaluationGraphProps> = ({
  evaluations,
  currentPly,
  totalPlies,
  onSelectPly,
}) => {
  const { t } = useI18n();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const gradientConfig = isDark ? EVALUATION_GRAPH_GRADIENT.dark : EVALUATION_GRAPH_GRADIENT.light;
  const redRgba = isDark ? RED_PLAYER_COLOR.darkRgba : RED_PLAYER_COLOR.rgba;
  const blackRgba = isDark ? BLACK_PLAYER_COLOR.darkRgba : BLACK_PLAYER_COLOR.rgba;
  const indicatorColor = isDark ? BLACK_PLAYER_COLOR.darkHex : BLACK_PLAYER_COLOR.hex;

  const height = 70;
  const paddingX = 12;
  const paddingY = 8;

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(360);
  const width = containerWidth;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = (): void => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setContainerWidth(Math.round(rect.width));
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          const w = entry.contentRect.width;
          if (w > 0) {
            setContainerWidth(Math.round(w));
          }
        }
      });
      ro.observe(el);
      return (): void => {
        ro.disconnect();
      };
    }
    return undefined;
  }, []);

  // Max clamp score in pawns (e.g. +/- 6.0 pawns)
  const maxCap = 6.0;

  // Group contiguous evaluated plies into segments to avoid plotting unevaluated positions at 0 cp
  const segments = useMemo(() => {
    if (totalPlies === 0) return [];

    const effectivePlies = Math.max(totalPlies, evaluations.length - 1);
    const stepX = (width - paddingX * 2) / Math.max(1, effectivePlies);
    const midY = height / 2;
    const innerH = (height - paddingY * 2) / 2;

    const segs: EvaluationPoint[][] = [];
    let currentSeg: EvaluationPoint[] = [];

    for (let p = 0; p <= effectivePlies; p++) {
      const val = evaluations[p];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const clampedVal = Math.max(-maxCap, Math.min(maxCap, val));
        const x = paddingX + p * stepX;
        // Positive val (Red advantage) goes upwards (smaller y)
        const y = midY - (clampedVal / maxCap) * innerH;
        currentSeg.push({ x, y, ply: p, val });
      } else if (currentSeg.length > 0) {
        segs.push(currentSeg);
        currentSeg = [];
      }
    }

    if (currentSeg.length > 0) {
      segs.push(currentSeg);
    }

    return segs;
  }, [evaluations, totalPlies, width, height, paddingX, paddingY, maxCap]);

  // Construct SVG paths for each contiguous segment of length >= 2
  const paths = useMemo(() => {
    const midY = height / 2;
    return segments
      .filter((seg) => seg.length >= 2)
      .map((seg) => {
        const first = seg[0];
        const last = seg[seg.length - 1];
        if (!first || !last) return null;
        const linePath = seg.reduce((acc, pt, idx) => {
          return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
        }, '');
        const areaPath = `${linePath} L ${last.x} ${midY} L ${first.x} ${midY} Z`;
        return { linePath, areaPath };
      })
      .filter((p): p is { linePath: string; areaPath: string } => p !== null);
  }, [segments, height]);

  // Evaluated point matching the current ply, if available
  const currentPoint = useMemo(() => {
    for (const seg of segments) {
      const found = seg.find((pt) => pt.ply === currentPly);
      if (found) return found;
    }
    return null;
  }, [segments, currentPly]);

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
        <span>{t('evaluation.graphTitle')}</span>
        <span className="font-mono text-slate-700 dark:text-slate-300">
          {t('evaluation.moveLabel')} {Math.ceil(currentPly / 2)} / {Math.ceil(totalPlies / 2)}
        </span>
      </div>

      <div ref={containerRef} className="relative w-full overflow-hidden cursor-crosshair">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[70px] rounded bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/60 transition-colors"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width <= 0) return;

            // Map click client X to SVG viewBox coordinate space
            const clickX = e.clientX - rect.left;
            const svgX = (clickX / rect.width) * width;

            // Determine proportion along the active horizontal plotting range [paddingX, width - paddingX]
            const usableWidth = width - paddingX * 2;
            const ratio = usableWidth > 0 ? (svgX - paddingX) / usableWidth : 0;
            const clampedRatio = Math.max(0, Math.min(1, ratio));

            const effectivePlies = Math.max(totalPlies, evaluations.length - 1);
            if (effectivePlies <= 0) {
              onSelectPly(0);
              return;
            }

            const targetPly = Math.round(clampedRatio * effectivePlies);
            const clampedPly = Math.max(0, Math.min(totalPlies, targetPly));
            onSelectPly(clampedPly);
          }}
        >
          <defs>
            <linearGradient
              id="evalAreaGradient"
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="0"
              y2={height}
            >
              <stop offset="0%" stopColor={redRgba(gradientConfig.maxOpacity)} />
              <stop offset="50%" stopColor={redRgba(gradientConfig.minOpacity)} />
              <stop offset="50%" stopColor={blackRgba(gradientConfig.minOpacity)} />
              <stop offset="100%" stopColor={blackRgba(gradientConfig.maxOpacity)} />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          {paths.map((p, i) => (
            <path key={`area-${i}`} d={p.areaPath} fill="url(#evalAreaGradient)" />
          ))}

          {/* Zero Axis */}
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            className="stroke-slate-300 dark:stroke-slate-500"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />

          {/* Line */}
          {paths.map((p, i) => (
            <path
              key={`line-${i}`}
              d={p.linePath}
              fill="none"
              className="stroke-slate-700 dark:stroke-slate-100"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* Single isolated points without enough neighbors for a line */}
          {segments
            .filter((seg) => seg.length === 1)
            .map((seg) => {
              const pt = seg[0];
              if (!pt) return null;
              return (
                <circle
                  key={`point-${pt.ply}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="1.5"
                  className="fill-slate-600 dark:fill-slate-300"
                />
              );
            })}

          {/* Current Ply Vertical Indicator */}
          <line
            x1={currentIndicatorX}
            y1={2}
            x2={currentIndicatorX}
            y2={height - 2}
            stroke={indicatorColor}
            className="dark:opacity-90"
            strokeWidth="2"
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
          />
          {currentPoint !== null && (
            <circle
              cx={currentIndicatorX}
              cy={currentPoint.y}
              r="3.5"
              fill={indicatorColor}
              className="stroke-white dark:stroke-slate-900"
              strokeWidth="1.5"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
