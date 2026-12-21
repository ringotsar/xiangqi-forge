/**
 * Tactical/opening analysis arrow and badge SVG layers for the target board lab
 * (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import React from 'react';
import { thirdVariantAlpha } from '@xiangqi-forge/design';
import { PIECE_RADIUS, xOf, yOf, type BoardLabState, type LabPiece } from './board-lab-data';
import { computeArrowGeometry, type ArrowSpec } from './board-lab-svg-helpers';

/** Builds the ordered list of active analysis arrows for the current lab state. */
export function buildAnalysisArrows(state: BoardLabState): ArrowSpec[] {
  const arrows: ArrowSpec[] = [];
  if (state.openingBook.on) {
    const col = state.openingBook.color;
    const a = state.openingBook.alpha;
    arrows.push(
      {
        key: 'ob-1',
        c1: 1,
        r1: 7,
        c2: 4,
        r2: 7,
        kind: 'straight',
        color: col,
        alpha: a,
        width: 7.5,
        endPad: PIECE_RADIUS + 3,
        label: '58 %',
      },
      {
        key: 'ob-2',
        c1: 7,
        r1: 9,
        c2: 6,
        r2: 7,
        kind: 'horse',
        color: col,
        alpha: Math.max(0.25, a * 0.72),
        width: 4.4,
        offset: -8,
        label: '29 %',
        labelSide: -1,
      },
      {
        key: 'ob-3',
        c1: 4,
        r1: 7,
        c2: 4,
        r2: 6,
        kind: 'straight',
        color: col,
        alpha: Math.max(0.2, a * 0.55),
        width: 3,
        label: '13 %',
        labelSide: -1,
      },
    );
  }
  if (state.multiPv.on) {
    const col = state.multiPv.color;
    const a = state.multiPv.alpha;
    arrows.push(
      {
        key: 'mpv-2',
        c1: 7,
        r1: 9,
        c2: 8,
        r2: 7,
        kind: 'horse',
        color: col,
        alpha: a,
        width: 5,
        analysisRank: 2,
      },
      {
        key: 'mpv-3',
        c1: 1,
        r1: 7,
        c2: 1,
        r2: 2,
        kind: 'cannon-capture',
        color: col,
        alpha: thirdVariantAlpha(a),
        width: 4,
        endPad: PIECE_RADIUS + 3,
        analysisRank: 3,
      },
    );
  }
  if (state.threatArrow.on) {
    arrows.push({
      key: 'threat',
      c1: 4,
      r1: 3,
      c2: 4,
      r2: 7,
      kind: 'straight',
      color: state.threatArrow.color,
      alpha: state.threatArrow.alpha,
      width: 3.6,
      dash: '10 7',
      hollowHead: true,
      endPad: PIECE_RADIUS + 3,
    });
  }
  if (state.bestMove.on) {
    arrows.push({
      key: 'best',
      c1: 7,
      r1: 9,
      c2: 6,
      r2: 7,
      kind: 'horse',
      color: state.bestMove.color,
      alpha: state.bestMove.alpha,
      width: 6,
      badge: '1',
      analysisRank: 1,
    });
  }
  if (state.expectedReply.on) {
    arrows.push({
      key: 'reply',
      c1: 4,
      r1: 3,
      c2: 6,
      r2: 3,
      kind: 'straight',
      color: state.expectedReply.color,
      alpha: state.expectedReply.alpha,
      width: 4.8,
      curve: -14,
      badge: '2',
    });
  }
  return arrows;
}

/** Layer 2b: tactical and opening analysis arrows with optional legibility casing. */
export const BoardArrowsLayer: React.FC<{
  readonly arrows: readonly ArrowSpec[];
  readonly useCasing: boolean;
  readonly casingCss: string;
}> = ({ arrows, useCasing, casingCss }) => (
  <g>
    {arrows.map((spec) => {
      const g = computeArrowGeometry(spec);
      const lineCap = spec.dash ? 'butt' : 'round';
      const pad = 1.2;
      const dashParts = spec.dash ? spec.dash.split(/\s+/).map(Number) : null;
      return (
        <g
          key={spec.key}
          opacity={spec.alpha}
          {...(spec.analysisRank !== undefined ? { 'data-analysis-arrow': spec.analysisRank } : {})}
        >
          {useCasing && (
            <>
              <path
                d={g.pathD}
                fill="none"
                stroke={casingCss}
                strokeWidth={spec.width + pad * 2}
                strokeLinecap={lineCap}
                strokeLinejoin="round"
                {...(dashParts
                  ? {
                      strokeDasharray: `${(dashParts[0] ?? 10) + pad * 2} ${Math.max(1, (dashParts[1] ?? 7) - pad * 2)}`,
                      strokeDashoffset: `${pad}`,
                    }
                  : {})}
              />
              {spec.hollowHead ? (
                <polyline
                  points={g.chevronPts}
                  fill="none"
                  stroke={casingCss}
                  strokeWidth={spec.width + pad * 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <>
                  <polygon points={g.headPts} fill={casingCss} />
                  <polyline
                    points={g.chevronPts}
                    fill="none"
                    stroke={casingCss}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                  />
                </>
              )}
            </>
          )}
          <path
            d={g.pathD}
            fill="none"
            stroke={spec.color}
            strokeWidth={spec.width}
            strokeLinecap={lineCap}
            strokeLinejoin="round"
            {...(spec.dash ? { strokeDasharray: spec.dash } : {})}
          />
          {spec.hollowHead ? (
            <polyline
              points={g.chevronPts}
              fill="none"
              stroke={spec.color}
              strokeWidth={spec.width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <polygon points={g.headPts} fill={spec.color} />
          )}
        </g>
      );
    })}
  </g>
);

/** Layer 5: ranked badges, opening percentages, and threatened-piece reticle. */
export const BoardBadgesLayer: React.FC<{
  readonly arrows: readonly ArrowSpec[];
  readonly state: BoardLabState;
  readonly threatenedPawn: LabPiece | undefined;
}> = ({ arrows, state, threatenedPawn }) => (
  <g>
    {arrows.map((spec) => {
      if (!spec.badge && !spec.label) return null;
      const g = computeArrowGeometry(spec);
      const side = spec.labelSide ?? 1;
      return (
        <React.Fragment key={`badge-${spec.key}`}>
          {spec.badge && (
            <g
              {...(spec.analysisRank !== undefined
                ? { 'data-analysis-badge': spec.analysisRank }
                : {})}
            >
              <circle
                cx={g.midX}
                cy={g.midY}
                r={9.5}
                fill={spec.color}
                stroke="#ffffff"
                strokeWidth={1.8}
              />
              <text
                x={g.midX}
                y={g.midY + 3.5}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill="#ffffff"
              >
                {spec.badge}
              </text>
            </g>
          )}
          {spec.label && (
            <g>
              <rect
                x={g.midX + g.normX * 20 * side - 18}
                y={g.midY + g.normY * 20 * side - 9}
                width={36}
                height={16}
                rx={4}
                fill="rgba(15,23,42,0.84)"
                stroke={spec.color}
                strokeWidth={1}
              />
              <text
                x={g.midX + g.normX * 20 * side}
                y={g.midY + g.normY * 20 * side + 3}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="#ffffff"
              >
                {spec.label}
              </text>
            </g>
          )}
        </React.Fragment>
      );
    })}
    {state.threatenedPieces.on &&
      threatenedPawn &&
      (() => {
        const bx = xOf(threatenedPawn.c) + PIECE_RADIUS * 0.72;
        const by = yOf(threatenedPawn.r) - PIECE_RADIUS * 0.72;
        return (
          <g>
            <circle
              cx={bx}
              cy={by}
              r={9.5}
              fill={state.threatenedPieces.color}
              stroke="#ffffff"
              strokeWidth={1.8}
            />
            <circle cx={bx} cy={by} r={4.2} fill="none" stroke="#ffffff" strokeWidth={1.5} />
            <line
              x1={bx}
              y1={by - 6.8}
              x2={bx}
              y2={by - 2.4}
              stroke="#ffffff"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <line
              x1={bx}
              y1={by + 2.4}
              x2={bx}
              y2={by + 6.8}
              stroke="#ffffff"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <line
              x1={bx - 6.8}
              y1={by}
              x2={bx - 2.4}
              y2={by}
              stroke="#ffffff"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <line
              x1={bx + 2.4}
              y1={by}
              x2={bx + 6.8}
              y2={by}
              stroke="#ffffff"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          </g>
        );
      })()}
  </g>
);
