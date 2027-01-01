/**
 * Pure builder of the ordered analysis arrow list for the board lab state.
 *
 * @remarks
 * Extracted from `BoardLabArrows.tsx` (issue #347, lot 11); the SVG layers
 * stay in that file and consume the specs built here.
 *
 * @packageDocumentation
 */
import { thirdVariantAlpha } from '@xiangqi-forge/design';
import { PIECE_RADIUS, type BoardLabState } from './board-lab-data';
import type { ArrowSpec } from './board-lab-svg-helpers';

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
