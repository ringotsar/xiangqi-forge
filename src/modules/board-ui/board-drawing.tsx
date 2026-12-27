/**
 * Stateless SVG decoration for the board's hand-drawn theme.
 *
 * @remarks
 * Geometry and doodles only: the board owns the shared SVG filters, grid,
 * interaction layers and game state. These elements cannot handle input.
 *
 * @packageDocumentation
 */
import type { FC } from 'react';

/**
 * Deterministically generates an organic hand-drawn Bézier path between two points.
 * Simulates the natural curvature, micro-wobble and pressure of children's felt-tip markers.
 */
export function getHandDrawnLinePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number = 0,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len === 0) return `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;

  const nx = -dy / len;
  const ny = dx / len;

  const segments = 4;
  let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const prevT = (i - 1) / segments;
    const midT = (prevT + t) / 2;

    const wobble = Math.sin(seed * 2.7 + i * 2.3) * 1.5 + Math.cos(seed * 1.3 + i * 3.7) * 0.8;

    const midX = x1 + dx * midT + nx * wobble;
    const midY = y1 + dy * midT + ny * wobble;
    const endWobble = i === segments ? 0 : wobble * 0.4;
    const targetX = x1 + dx * t + nx * endWobble;
    const targetY = y1 + dy * t + ny * endWobble;

    d += ` Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${targetX.toFixed(1)} ${targetY.toFixed(1)}`;
  }
  return d;
}

/**
 * Hand-drawn River component with vector lettering "R I V I È R E", ripples and swimming fish.
 */
export const ChildDrawingRiver: FC<{
  centerX: number;
  riverMidY: number;
  col2X: number;
  col6X: number;
  marginX: number;
  width: number;
}> = ({ centerX, riverMidY, col2X, col6X, marginX, width }) => {
  const startX = centerX - 68;
  const y = riverMidY - 10;

  return (
    <g className="select-none pointer-events-none" opacity="0.95" filter="url(#handDrawnFilter)">
      {/* Wavy River Water Currents */}
      <path
        d={`M ${marginX + 6} ${riverMidY - 15} Q ${marginX + 28} ${riverMidY - 21} ${marginX + 52} ${riverMidY - 15} T ${marginX + 102} ${riverMidY - 15} M ${width - marginX - 102} ${riverMidY - 15} Q ${width - marginX - 78} ${riverMidY - 21} ${width - marginX - 52} ${riverMidY - 15} T ${width - marginX - 6} ${riverMidY - 15}`}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={`M ${marginX + 16} ${riverMidY + 16} Q ${marginX + 42} ${riverMidY + 22} ${marginX + 68} ${riverMidY + 16} T ${marginX + 118} ${riverMidY + 16} M ${width - marginX - 118} ${riverMidY + 16} Q ${width - marginX - 92} ${riverMidY + 22} ${width - marginX - 68} ${riverMidY + 16} T ${width - marginX - 16} ${riverMidY + 16}`}
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Left Swimming Fish Doodle */}
      <g transform={`translate(${col2X - 32}, ${riverMidY})`}>
        <path
          d="M -14 0 C -10 -6 0 -5 6 0 C 0 5 -10 6 -14 0 Z M -14 0 L -21 -5 L -21 5 Z"
          fill="#e0f2fe"
          stroke="#0284c7"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="2" cy="-1" r="1.2" fill="#0284c7" />
        <path d="M -4 -2 Q -2 0 -4 2" fill="none" stroke="#0284c7" strokeWidth="1" />
      </g>

      {/* Right Swimming Fish Doodle */}
      <g transform={`translate(${col6X + 32}, ${riverMidY})`}>
        <path
          d="M 14 0 C 10 -6 0 -5 -6 0 C 0 5 10 6 14 0 Z M 14 0 L 21 -5 L 21 5 Z"
          fill="#e0f2fe"
          stroke="#0284c7"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="-2" cy="-1" r="1.2" fill="#0284c7" />
        <path d="M 4 -2 Q 2 0 4 2" fill="none" stroke="#0284c7" strokeWidth="1" />
      </g>

      {/* Hand-drawn vector lettering "R I V I È R E" */}
      <g stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* R */}
        <path d={`M ${startX + 1} ${y} Q ${startX + 0.5} ${y + 10} ${startX + 1} ${y + 20}`} />
        <path
          d={`M ${startX + 1} ${y} Q ${startX + 11} ${y - 1} ${startX + 11} ${y + 7.5} Q ${startX + 11} ${y + 11.5} ${startX + 1} ${y + 11.5}`}
        />
        <path
          d={`M ${startX + 3} ${y + 11.5} Q ${startX + 7.5} ${y + 15} ${startX + 12} ${y + 20}`}
        />

        {/* I */}
        <path d={`M ${startX + 19} ${y} L ${startX + 26} ${y}`} />
        <path d={`M ${startX + 22.5} ${y} Q ${startX + 23} ${y + 10} ${startX + 22.5} ${y + 20}`} />
        <path d={`M ${startX + 19} ${y + 20} L ${startX + 26} ${y + 20}`} />

        {/* V */}
        <path d={`M ${startX + 34} ${y} Q ${startX + 37.5} ${y + 11} ${startX + 40.5} ${y + 20}`} />
        <path d={`M ${startX + 40.5} ${y + 20} Q ${startX + 43.5} ${y + 10} ${startX + 47} ${y}`} />

        {/* I */}
        <path d={`M ${startX + 55} ${y} L ${startX + 62} ${y}`} />
        <path d={`M ${startX + 58.5} ${y} Q ${startX + 58} ${y + 10} ${startX + 58.5} ${y + 20}`} />
        <path d={`M ${startX + 55} ${y + 20} L ${startX + 62} ${y + 20}`} />

        {/* È (accent grave: tilted from upper-left down to lower-right) */}
        <path d={`M ${startX + 70} ${y} Q ${startX + 69.5} ${y + 10} ${startX + 70} ${y + 20}`} />
        <path d={`M ${startX + 70} ${y} Q ${startX + 76} ${y - 0.5} ${startX + 80} ${y}`} />
        <path
          d={`M ${startX + 70} ${y + 10} Q ${startX + 75} ${y + 9.5} ${startX + 78} ${y + 10}`}
        />
        <path
          d={`M ${startX + 70} ${y + 20} Q ${startX + 76} ${y + 19.5} ${startX + 81} ${y + 20}`}
        />
        <path
          d={`M ${startX + 72} ${y - 6} Q ${startX + 74.5} ${y - 3} ${startX + 77} ${y - 0.5}`}
          strokeWidth="2.8"
        />

        {/* R */}
        <path d={`M ${startX + 89} ${y} Q ${startX + 88.5} ${y + 10} ${startX + 89} ${y + 20}`} />
        <path
          d={`M ${startX + 89} ${y} Q ${startX + 99} ${y - 1} ${startX + 99} ${y + 7.5} Q ${startX + 99} ${y + 11.5} ${startX + 89} ${y + 11.5}`}
        />
        <path
          d={`M ${startX + 91} ${y + 11.5} Q ${startX + 95.5} ${y + 15} ${startX + 100} ${y + 20}`}
        />

        {/* E */}
        <path
          d={`M ${startX + 108} ${y} Q ${startX + 107.5} ${y + 10} ${startX + 108} ${y + 20}`}
        />
        <path d={`M ${startX + 108} ${y} Q ${startX + 114} ${y - 0.5} ${startX + 118} ${y}`} />
        <path
          d={`M ${startX + 108} ${y + 10} Q ${startX + 113} ${y + 9.5} ${startX + 116} ${y + 10}`}
        />
        <path
          d={`M ${startX + 108} ${y + 20} Q ${startX + 114} ${y + 19.5} ${startX + 119} ${y + 20}`}
        />
      </g>
    </g>
  );
};

/** Renders the same smiling sun geometry at a cell centre, scaled to fit the gap between four pieces. */
const ChildDrawingSun: FC<{ cx: number; cy: number; rayKeyPrefix: string }> = ({
  cx,
  cy,
  rayKeyPrefix,
}) => (
  <g transform={`translate(${cx}, ${cy}) scale(0.8)`}>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
      const rad = (angle * Math.PI) / 180;
      return (
        <line
          key={`${rayKeyPrefix}_${angle}`}
          // Fixed precision avoids V8 vs JavaScriptCore rounding drift on Math.sin/cos.
          x1={(Math.cos(rad) * 9).toFixed(2)}
          y1={(Math.sin(rad) * 9).toFixed(2)}
          x2={(Math.cos(rad) * 14).toFixed(2)}
          y2={(Math.sin(rad) * 14).toFixed(2)}
          stroke="#f59e0b"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
    })}
    <circle cx="0" cy="0" r="8" fill="#facc15" stroke="#f59e0b" strokeWidth="1.4" />
    <circle cx="-2.5" cy="-2" r="0.9" fill="#78350f" />
    <circle cx="2.5" cy="-2" r="0.9" fill="#78350f" />
    <path
      d="M -3 1.5 Q 0 4.5 3 1.5"
      fill="none"
      stroke="#78350f"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </g>
);

/** Centred five-pointed star (outer radius 6) drawn around a cell centre. */
const STAR_PATH =
  'M 0 -6 L 1.5 -2.1 L 5.7 -1.9 L 2.5 0.8 L 3.5 4.9 L 0 2.6 L-3.5 4.9 L-2.5 0.8 L-5.7 -1.9 L-1.5 -2.1 Z';

/** Centred little heart (about 11x13) drawn around a cell centre. */
const HEART_PATH =
  'M 0 5 C-1 2 -5.5 -1 -5.5 -3.8 C-5.5 -6.8 -1.8 -7.6 0 -5.2 C1.8 -7.6 5.5 -6.8 5.5 -3.8 C5.5 -1 1 2 0 5 Z';

/** A cell is addressed by the board coordinates of its lower-left intersection. */
type CellRef = readonly [col: number, row: number];

const STAR_CELLS: { cell: CellRef; fill: string; stroke: string }[] = [
  { cell: [0, 7], fill: '#10b981', stroke: '#047857' },
  { cell: [0, 6], fill: '#fbbf24', stroke: '#f59e0b' },
  { cell: [0, 3], fill: '#fbbf24', stroke: '#f59e0b' },
  { cell: [0, 1], fill: '#f97316', stroke: '#ea580c' },
  { cell: [7, 3], fill: '#fbbf24', stroke: '#f59e0b' },
  { cell: [7, 1], fill: '#10b981', stroke: '#047857' },
];

const HEART_CELLS: { cell: CellRef; fill: string; stroke: string }[] = [
  { cell: [0, 5], fill: '#fb7185', stroke: '#e11d48' },
  { cell: [0, 2], fill: '#34d399', stroke: '#059669' },
  { cell: [7, 6], fill: '#e11d48', stroke: '#be123c' },
  { cell: [7, 5], fill: '#f97316', stroke: '#ea580c' },
  { cell: [7, 2], fill: '#60a5fa', stroke: '#2563eb' },
];

/**
 * Hand-drawn decorations centred inside board cells (PMB-03, decision D5):
 * happy suns, fluffy clouds, stars and hearts that used to sit in the wide
 * picture margins now live in the gaps between four intersections, drawn in
 * the grid layer under the pieces. Every motif stays within ~12 SVG units of
 * its cell centre (a centre is ~39.6 units from each neighbouring
 * intersection, a piece disc reaches ~25), so nothing touches a piece face.
 * Cells avoid the river band (row 4) and the palaces. Coordinates derive from
 * `posToCoords` only — no absolute pixel of the former 584x640 picture.
 */
export const ChildDrawingDoodles: FC<{
  posToCoords: (col: number, row: number) => { x: number; y: number };
}> = ({ posToCoords }) => {
  const cellCentre = ([col, row]: CellRef) => {
    const a = posToCoords(col, row);
    const b = posToCoords(col + 1, row + 1);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const sunTopLeft = cellCentre([0, 8]);
  const sunTopRight = cellCentre([7, 8]);
  const cloudLeft = cellCentre([2, 8]);
  const cloudRight = cellCentre([5, 8]);

  return (
    <g className="select-none pointer-events-none" filter="url(#handDrawnFilter)">
      {/* Top corner suns and top-row clouds */}
      <ChildDrawingSun cx={sunTopLeft.x} cy={sunTopLeft.y} rayKeyPrefix="sun_ray" />
      <ChildDrawingSun cx={sunTopRight.x} cy={sunTopRight.y} rayKeyPrefix="sun2_ray" />
      <g transform={`translate(${cloudLeft.x}, ${cloudLeft.y}) scale(0.85)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>
      <g transform={`translate(${cloudRight.x}, ${cloudRight.y}) scale(0.85)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>

      {/* Stars and hearts down the first and last columns of cells */}
      {STAR_CELLS.map(({ cell, fill, stroke }) => {
        const c = cellCentre(cell);
        return (
          <path
            key={`star_${cell[0]}_${cell[1]}`}
            d={STAR_PATH}
            transform={`translate(${c.x}, ${c.y})`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1"
          />
        );
      })}
      {HEART_CELLS.map(({ cell, fill, stroke }) => {
        const c = cellCentre(cell);
        return (
          <path
            key={`heart_${cell[0]}_${cell[1]}`}
            d={HEART_PATH}
            transform={`translate(${c.x}, ${c.y})`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.1"
          />
        );
      })}
    </g>
  );
};
