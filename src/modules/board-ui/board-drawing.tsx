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
export function getHandDrawnLinePath(x1: number, y1: number, x2: number, y2: number, seed: number = 0): string {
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
        <path d={`M ${startX + 1} ${y} Q ${startX + 11} ${y - 1} ${startX + 11} ${y + 7.5} Q ${startX + 11} ${y + 11.5} ${startX + 1} ${y + 11.5}`} />
        <path d={`M ${startX + 3} ${y + 11.5} Q ${startX + 7.5} ${y + 15} ${startX + 12} ${y + 20}`} />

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
        <path d={`M ${startX + 70} ${y + 10} Q ${startX + 75} ${y + 9.5} ${startX + 78} ${y + 10}`} />
        <path d={`M ${startX + 70} ${y + 20} Q ${startX + 76} ${y + 19.5} ${startX + 81} ${y + 20}`} />
        <path d={`M ${startX + 72} ${y - 6} Q ${startX + 74.5} ${y - 3} ${startX + 77} ${y - 0.5}`} strokeWidth="2.8" />

        {/* R */}
        <path d={`M ${startX + 89} ${y} Q ${startX + 88.5} ${y + 10} ${startX + 89} ${y + 20}`} />
        <path d={`M ${startX + 89} ${y} Q ${startX + 99} ${y - 1} ${startX + 99} ${y + 7.5} Q ${startX + 99} ${y + 11.5} ${startX + 89} ${y + 11.5}`} />
        <path d={`M ${startX + 91} ${y + 11.5} Q ${startX + 95.5} ${y + 15} ${startX + 100} ${y + 20}`} />

        {/* E */}
        <path d={`M ${startX + 108} ${y} Q ${startX + 107.5} ${y + 10} ${startX + 108} ${y + 20}`} />
        <path d={`M ${startX + 108} ${y} Q ${startX + 114} ${y - 0.5} ${startX + 118} ${y}`} />
        <path d={`M ${startX + 108} ${y + 10} Q ${startX + 113} ${y + 9.5} ${startX + 116} ${y + 10}`} />
        <path d={`M ${startX + 108} ${y + 20} Q ${startX + 114} ${y + 19.5} ${startX + 119} ${y + 20}`} />
      </g>
    </g>
  );
};

/**
 * Hand-drawn margin decorations: happy suns, fluffy clouds, stars, and hearts.
 */
export const ChildDrawingDoodles: FC<{ width: number; marginX: number }> = ({ width }) => {
  const rightOffset = width - 540;
  return (
    <g className="select-none pointer-events-none" filter="url(#handDrawnFilter)">
      {/* Top-Left Happy Sun */}
      <g transform="translate(32, 22)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          return (
            <line
              key={`sun_ray_${angle}`}
              x1={Math.cos(rad) * 9}
              y1={Math.sin(rad) * 9}
              x2={Math.cos(rad) * 14}
              y2={Math.sin(rad) * 14}
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="0" cy="0" r="8" fill="#facc15" stroke="#f59e0b" strokeWidth="1.4" />
        <circle cx="-2.5" cy="-2" r="0.9" fill="#78350f" />
        <circle cx="2.5" cy="-2" r="0.9" fill="#78350f" />
        <path d="M -3 1.5 Q 0 4.5 3 1.5" fill="none" stroke="#78350f" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Top-Right Happy Sun */}
      <g transform={`translate(${width - 32}, 22)`}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          return (
            <line
              key={`sun2_ray_${angle}`}
              x1={Math.cos(rad) * 9}
              y1={Math.sin(rad) * 9}
              x2={Math.cos(rad) * 14}
              y2={Math.sin(rad) * 14}
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          );
        })}
        <circle cx="0" cy="0" r="8" fill="#facc15" stroke="#f59e0b" strokeWidth="1.4" />
        <circle cx="-2.5" cy="-2" r="0.9" fill="#78350f" />
        <circle cx="2.5" cy="-2" r="0.9" fill="#78350f" />
        <path d="M -3 1.5 Q 0 4.5 3 1.5" fill="none" stroke="#78350f" strokeWidth="1.1" strokeLinecap="round" />
      </g>

      {/* Top Margin Clouds */}
      <g transform={`translate(${Math.round(width * 0.33)}, 16)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>
      <g transform={`translate(${Math.round(width * 0.67)}, 16)`}>
        <path
          d="M -9 2 C -11 -2 -8 -5 -5 -4 C -3 -7 3 -7 5 -4 C 9 -5 11 -2 9 2 C 12 5 9 7 6 6 L -6 6 C -10 7 -12 5 -9 2 Z"
          fill="#e0f2fe"
          stroke="#38bdf8"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </g>

      {/* Colorful Five-Pointed Left Margin Stars */}
      <path
        d="M 24 95 L 25.5 98.5 L 29.5 99 L 26.5 101.8 L 27.5 105.8 L 24 103.5 L 20.5 105.8 L 21.5 101.8 L 18.5 99 L 22.5 98.5 Z"
        fill="#10b981"
        stroke="#047857"
        strokeWidth="1"
      />
      <path
        d="M 26 135 L 27.5 138.5 L 31.5 139 L 28.5 141.8 L 29.5 145.8 L 26 143.5 L 22.5 145.8 L 23.5 141.8 L 20.5 139 L 24.5 138.5 Z"
        fill="#fbbf24"
        stroke="#f59e0b"
        strokeWidth="1"
      />
      <path
        d="M 22 415 L 23.5 418.5 L 27.5 419 L 24.5 421.8 L 25.5 425.8 L 22 423.5 L 18.5 425.8 L 19.5 421.8 L 16.5 419 L 20.5 418.5 Z"
        fill="#fbbf24"
        stroke="#f59e0b"
        strokeWidth="1"
      />
      <path
        d="M 25 555 L 26.5 558.5 L 30.5 559 L 27.5 561.8 L 28.5 565.8 L 25 563.5 L 21.5 565.8 L 22.5 561.8 L 19.5 559 L 23.5 558.5 Z"
        fill="#f97316"
        stroke="#ea580c"
        strokeWidth="1"
      />

      {/* Little Hearts in Left Margin */}
      <path
        d="M 24 245 C 24 242 20 240 18 243 C 16 240 12 242 12 245 C 12 250 18 254 18 254 C 18 254 24 250 24 245 Z"
        fill="#fb7185"
        stroke="#e11d48"
        strokeWidth="1.1"
      />
      <path
        d="M 22 485 C 22 482 18 480 16 483 C 14 480 10 482 10 485 C 10 490 16 494 16 494 C 16 494 22 490 22 485 Z"
        fill="#34d399"
        stroke="#059669"
        strokeWidth="1.1"
      />

      {/* Right Margin Stars & Hearts - dynamically translated with rightOffset */}
      <g transform={`translate(${rightOffset}, 0)`}>
        <path
          d="M 520 220 C 520 217 516 215 514 218 C 512 215 508 217 508 220 C 508 225 514 229 514 229 C 514 229 520 225 520 220 Z"
          fill="#e11d48"
          stroke="#be123c"
          strokeWidth="1.1"
        />
        <path
          d="M 522 255 C 522 252 518 250 516 253 C 514 250 510 252 510 255 C 510 260 516 264 516 264 C 516 264 522 260 522 255 Z"
          fill="#f97316"
          stroke="#ea580c"
          strokeWidth="1.1"
        />
        <path
          d="M 522 415 L 523.5 418.5 L 527.5 419 L 524.5 421.8 L 525.5 425.8 L 522 423.5 L 518.5 425.8 L 519.5 421.8 L 516.5 419 L 520.5 418.5 Z"
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="1"
        />
        <path
          d="M 522 465 C 522 462 518 460 516 463 C 514 460 510 462 510 465 C 510 470 516 474 516 474 C 516 474 522 470 522 465 Z"
          fill="#60a5fa"
          stroke="#2563eb"
          strokeWidth="1.1"
        />
        <path
          d="M 522 520 L 523.5 523.5 L 527.5 524 L 524.5 526.8 L 525.5 530.8 L 522 528.5 L 518.5 530.8 L 519.5 526.8 L 516.5 524 L 520.5 523.5 Z"
          fill="#10b981"
          stroke="#047857"
          strokeWidth="1"
        />
      </g>
    </g>
  );
};
