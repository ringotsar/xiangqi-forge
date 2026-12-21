/**
 * Pure SVG geometry and piece rendering helpers for the target board lab
 * (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import React from 'react';
import type { PieceTheme } from '@xiangqi-forge/design';
import { PIECE_RADIUS, xOf, yOf, type LabPiece } from './board-lab-data';

/** Descriptor for one tactical or opening analysis arrow on the lab SVG. */
export interface ArrowSpec {
  readonly key: string;
  readonly c1: number;
  readonly r1: number;
  readonly c2: number;
  readonly r2: number;
  readonly kind?: 'straight' | 'horse' | 'cannon-capture';
  readonly color: string;
  readonly alpha: number;
  readonly width: number;
  readonly dash?: string;
  readonly hollowHead?: boolean;
  readonly curve?: number;
  readonly badge?: string;
  readonly label?: string;
  readonly endPad?: number;
  readonly labelSide?: number;
  readonly offset?: number;
  readonly analysisRank?: number;
}

/** Computed SVG path and label anchor geometry for an arrow. */
export interface ArrowGeometry {
  readonly pathD: string;
  readonly headPts: string;
  readonly chevronPts: string;
  readonly midX: number;
  readonly midY: number;
  readonly normX: number;
  readonly normY: number;
}

function finalizeGeometry(
  pathD: string,
  ex: number,
  ey: number,
  bx: number,
  by: number,
  ang: number,
  headW: number,
  midX: number,
  midY: number,
  normX: number,
  normY: number,
): ArrowGeometry {
  const hLeft = `${bx - headW * Math.sin(ang)},${by + headW * Math.cos(ang)}`;
  const hRight = `${bx + headW * Math.sin(ang)},${by - headW * Math.cos(ang)}`;
  return {
    pathD,
    headPts: `${ex},${ey} ${hLeft} ${hRight}`,
    chevronPts: `${hLeft} ${ex},${ey} ${hRight}`,
    midX,
    midY,
    normX,
    normY,
  };
}

/** Computes exact horse-L, curved cannon-capture, or straight arrow geometry. */
export function computeArrowGeometry(spec: ArrowSpec): ArrowGeometry {
  const { c1, r1, c2, r2, kind = 'straight', width, curve = 0, endPad = 6, offset = 0 } = spec;
  const fx = xOf(c1);
  const fy = yOf(r1);
  const tx0 = xOf(c2);
  const ty0 = yOf(r2);
  const headLen = Math.max(11, width * 2.5);
  const headW = Math.max(6.5, width * 1.5);

  if (kind === 'horse') {
    const dCol = c2 - c1;
    const dRow = r2 - r1;
    const pCol = Math.abs(dCol) === 2 ? c1 + Math.sign(dCol) : c1;
    const pRow = Math.abs(dCol) === 2 ? r1 : r1 + Math.sign(dRow);
    const px = xOf(pCol) + offset;
    const py = yOf(pRow);
    const sx = fx + offset;
    const sy = fy;
    const tx = tx0 + offset;
    const ty = ty0;
    const odx = px - sx;
    const ody = py - sy;
    const od = Math.hypot(odx, ody) || 1;
    const s2x = sx + (odx / od) * 14;
    const s2y = sy + (ody / od) * 14;
    const ddx = tx - px;
    const ddy = ty - py;
    const dd = Math.hypot(ddx, ddy) || 1;
    const ex = tx - (ddx / dd) * endPad;
    const ey = ty - (ddy / dd) * endPad;
    const ang = Math.atan2(ddy, ddx);
    const bx = ex - headLen * Math.cos(ang);
    const by = ey - headLen * Math.sin(ang);
    return finalizeGeometry(
      `M ${s2x} ${s2y} L ${px} ${py} L ${bx} ${by}`,
      ex,
      ey,
      bx,
      by,
      ang,
      headW,
      px + (bx - px) * 0.45,
      py + (by - py) * 0.45,
      -ddy / dd,
      ddx / dd,
    );
  }

  if (kind === 'cannon-capture') {
    const altitude = 28;
    const isHorizontal = r1 === r2;
    const cx = isHorizontal ? (fx + tx0) / 2 : fx - 2 * altitude;
    const cy = isHorizontal ? fy - 2 * altitude : (fy + ty0) / 2;
    const stx = cx - fx;
    const sty = cy - fy;
    const std = Math.hypot(stx, sty) || 1;
    const sx = fx + (stx / std) * 16;
    const sy = fy + (sty / std) * 16;
    const etx = tx0 - cx;
    const ety = ty0 - cy;
    const etd = Math.hypot(etx, ety) || 1;
    const ex = tx0 - (etx / etd) * endPad;
    const ey = ty0 - (ety / etd) * endPad;
    const ang = Math.atan2(ety, etx);
    const bx = ex - headLen * Math.cos(ang);
    const by = ey - headLen * Math.sin(ang);
    return finalizeGeometry(
      `M ${sx} ${sy} Q ${cx} ${cy} ${bx} ${by}`,
      ex,
      ey,
      bx,
      by,
      ang,
      headW,
      0.25 * sx + 0.5 * cx + 0.25 * bx,
      0.25 * sy + 0.5 * cy + 0.25 * by,
      isHorizontal ? 0 : -1,
      isHorizontal ? -1 : 0,
    );
  }

  const dx = tx0 - fx;
  const dy = ty0 - fy;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const sx = fx + ux * 16;
  const sy = fy + uy * 16;
  const ex = tx0 - ux * endPad;
  const ey = ty0 - uy * endPad;
  const mx = (sx + ex) / 2 - uy * curve;
  const my = (sy + ey) / 2 + ux * curve;
  const tdx = curve === 0 ? ex - sx : ex - mx;
  const tdy = curve === 0 ? ey - sy : ey - my;
  const ang = Math.atan2(tdy, tdx);
  const bx = ex - headLen * Math.cos(ang);
  const by = ey - headLen * Math.sin(ang);
  return finalizeGeometry(
    curve === 0 ? `M ${sx} ${sy} L ${bx} ${by}` : `M ${sx} ${sy} Q ${mx} ${my} ${bx} ${by}`,
    ex,
    ey,
    bx,
    by,
    ang,
    headW,
    curve === 0 ? sx + (bx - sx) * 0.5 : 0.25 * sx + 0.5 * mx + 0.25 * bx,
    curve === 0 ? sy + (by - sy) * 0.5 : 0.25 * sy + 0.5 * my + 0.25 * by,
    -uy,
    ux,
  );
}

/** Optional attributes passed when rendering one SVG piece disc. */
export interface RenderPieceExtra {
  readonly key?: string;
  readonly className?: string;
  readonly opacity?: number;
  readonly dataId?: string;
  readonly dataLayer?: string;
  readonly dataDragGhost?: boolean;
  readonly onPointerDown?: (event: React.PointerEvent<SVGGElement>) => void;
}

/** Renders one themed Xiangqi piece disc at the provided SVG transform. */
export function renderPieceGraphic(
  piece: LabPiece,
  pieceTheme: PieceTheme,
  transform: string,
  extra?: RenderPieceExtra,
): React.ReactElement {
  const fill = piece.red ? 'url(#board-lab-disc-red)' : 'url(#board-lab-disc-black)';
  const rim = piece.red ? pieceTheme.redRimColor : pieceTheme.blackRimColor;
  const ink = piece.red ? pieceTheme.redTextColor : pieceTheme.blackTextColor;
  const glyph =
    pieceTheme.styleMode === 'western'
      ? piece.wxf
      : pieceTheme.styleMode === 'icons'
        ? piece.icon
        : piece.zh;
  const fontSize = pieceTheme.styleMode === 'western' ? 20 : 25;
  const yOff = pieceTheme.styleMode === 'western' ? 7 : 9;

  return (
    <g
      key={extra?.key}
      className={extra?.className}
      opacity={extra?.opacity}
      data-id={extra?.dataId}
      data-layer={extra?.dataLayer}
      {...(extra?.dataDragGhost ? { 'data-drag-ghost': '' } : {})}
      transform={transform}
      onPointerDown={extra?.onPointerDown}
    >
      <circle r={PIECE_RADIUS} fill={fill} stroke={rim} strokeWidth={2} />
      <circle r={PIECE_RADIUS - 4.5} fill="none" stroke={rim} strokeWidth={1} opacity={0.75} />
      <text
        x={0}
        y={yOff}
        textAnchor="middle"
        fontSize={fontSize}
        fontWeight={700}
        fontFamily={pieceTheme.styleMode === 'traditional' ? 'serif' : 'Outfit, sans-serif'}
        fill={ink}
      >
        {glyph}
      </text>
    </g>
  );
}
