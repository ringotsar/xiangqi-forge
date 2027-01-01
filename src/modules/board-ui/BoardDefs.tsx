/**
 * Static SVG definitions of the board: texture gradient, PV arrow marker,
 * highlight glow filter and hand-drawn wobble filter.
 *
 * @remarks
 * Extracted from `XiangqiBoard.tsx` (issue #347, lot 4). The markup is
 * byte-for-byte the former inline `<defs>` block, guarded by the frozen-DOM
 * parity test (`board-markup-parity.test.tsx`).
 *
 * @packageDocumentation
 */
import type { BoardOverlayTokens, BoardTheme } from './themes';

/** Props of the board definitions block. */
export interface BoardDefsProps {
  readonly boardTheme: BoardTheme;
  readonly overlayTokens: BoardOverlayTokens;
}

/** Renders the static `<defs>` of the board SVG. */
export function BoardDefs({ boardTheme, overlayTokens }: BoardDefsProps) {
  return (
    <defs>
      {/* Board texture background gradient */}
      <linearGradient id="boardWoodGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={boardTheme.bgGradient[0]} />
        <stop offset="40%" stopColor={boardTheme.bgGradient[1]} />
        <stop offset="70%" stopColor={boardTheme.bgGradient[2]} />
        <stop offset="100%" stopColor={boardTheme.bgGradient[3]} />
      </linearGradient>

      {/* PV Tactical Arrow Marker */}
      <marker
        id="pvArrowHead"
        viewBox="0 0 10 10"
        refX="6"
        refY="5"
        markerWidth="8"
        markerHeight="8"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill={overlayTokens.pvArrow.fill} />
      </marker>

      {/* Glow filter for highlights */}
      <filter id="auraGlow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
      </filter>

      {/* Authentic Crayon / Felt Pen wobble filter for child drawing */}
      <filter id="handDrawnFilter" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="noise"
          scale="1.6"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  );
}
