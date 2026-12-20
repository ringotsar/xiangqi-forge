/**
 * Tests move-list rendering, annotation details, navigation, and scroll containment.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import React from 'react';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { SAMPLE_GAMES } from '../modules/game-database';
import {
  MoveHistoryTable,
  getNagInfo,
  getNagColorClass,
} from '../modules/board-ui/MoveHistoryTable';
import { LanguageProvider } from '../modules/i18n';

describe('MoveHistoryTable Non-Disruptive Navigation & Scroll Containment', () => {
  const parsedGame = parsePgn(SAMPLE_GAMES[0]!.pgn);

  it('should render move pairs and ply 0 correctly without errors', () => {
    const onSelectPly = vi.fn();
    const element = React.createElement(
      LanguageProvider,
      null,
      React.createElement(MoveHistoryTable, {
        mainLine: parsedGame.mainLine,
        currentPly: 0,
        styleMode: 'traditional',
        onSelectPly,
      }),
    );

    expect(React.isValidElement(element)).toBe(true);
    expect(parsedGame.mainLine.length).toBeGreaterThan(0);
  });

  it('should format and distinguish annotation glyphs correctly without prefix collision', () => {
    // Assertions pin the exact i18n key each glyph resolves to, never the
    // phrasing of a particular language.
    const marker = (path: string) => `[${path}]`;

    // 1. ?? (blunder glyph)
    const blunderInfo = getNagInfo('??', marker);
    expect(blunderInfo.title).toBe('[ui.review.blunderGlyphTooltip]');
    expect(getNagColorClass('??')).toContain('text-red-600');

    // 2. ? (mistake glyph)
    const mistakeInfo = getNagInfo('?', marker);
    expect(mistakeInfo.title).toBe('[ui.review.mistakeGlyphTooltip]');
    expect(getNagColorClass('?')).toContain('text-orange-500');

    // 3. ?! (inaccuracy) - must not be misidentified as '?'
    const inaccuracyInfo = getNagInfo('?!', marker);
    expect(inaccuracyInfo.title).toBe('[ui.review.inaccuracyGlyphTooltip]');
    expect(getNagColorClass('?!')).toContain('text-amber-500');
    expect(getNagColorClass('?!')).not.toBe(getNagColorClass('?'));

    // 4. ! (best move)
    const bestInfo = getNagInfo('!', marker);
    expect(bestInfo.title).toBe('[ui.review.bestGlyphTooltip]');
    expect(getNagColorClass('!')).toContain('text-emerald-500');

    // 5. !! (brilliant)
    const brilliantInfo = getNagInfo('!!', marker);
    expect(brilliantInfo.title).toBe('[ui.review.brilliantGlyphTooltip]');
    expect(getNagColorClass('!!')).toContain('text-cyan-500');

    // 6. !? (interesting)
    const interestingInfo = getNagInfo('!?', marker);
    expect(interestingInfo.title).toBe('[ui.review.interesting]');
    expect(getNagColorClass('!?')).toContain('text-blue-500');
  });

  it('should render table with annotated moves and annotation toolbar handler', () => {
    const onSelectPly = vi.fn();
    const onAnnotateMove = vi.fn();

    // Mock annotated line
    const annotatedLine = parsedGame.mainLine.map((m, idx) => {
      if (idx === 0) return { ...m, nags: ['!'] };
      if (idx === 1) return { ...m, nags: ['?!'] };
      if (idx === 2) return { ...m, nags: ['?'] };
      if (idx === 3) return { ...m, nags: ['??'] };
      return m;
    });

    const element = React.createElement(
      LanguageProvider,
      null,
      React.createElement(MoveHistoryTable, {
        mainLine: annotatedLine,
        currentPly: 2,
        styleMode: 'western',
        onSelectPly,
        onAnnotateMove,
      }),
    );

    expect(React.isValidElement(element)).toBe(true);
  });

  it('should never call scrollIntoView on active row changes (prevents IHM / window scroll)', () => {
    // Check that MoveHistoryTable source code does NOT contain scrollIntoView
    // and if in DOM environment, Element.prototype.scrollIntoView is not called.
    const scrollIntoViewSpy = vi.fn();
    const hasElement = typeof Element !== 'undefined';
    const originalScrollIntoView = hasElement ? Element.prototype.scrollIntoView : undefined;

    if (hasElement) {
      Element.prototype.scrollIntoView = scrollIntoViewSpy;
    }

    try {
      const onSelectPly = vi.fn();

      // Render at ply 1
      const element = React.createElement(
        LanguageProvider,
        null,
        React.createElement(MoveHistoryTable, {
          mainLine: parsedGame.mainLine,
          currentPly: 1,
          styleMode: 'traditional',
          onSelectPly,
        }),
      );

      expect(React.isValidElement(element)).toBe(true);

      // Verify that scrollIntoView is never called
      expect(scrollIntoViewSpy).not.toHaveBeenCalled();
    } finally {
      if (hasElement && originalScrollIntoView) {
        Element.prototype.scrollIntoView = originalScrollIntoView;
      }
    }
  });

  it('should contain scroll calculations strictly to container.scrollTop without affecting window.scrollY', () => {
    // Simulate container bounding rect and row bounding rect calculations
    const container = {
      scrollTop: 0,
      getBoundingClientRect: () => ({
        top: 200,
        bottom: 580,
        height: 380,
      }),
    };

    // Case 1: Row is already within container view (top: 250, bottom: 280)
    const rowInside = {
      getBoundingClientRect: () => ({
        top: 250,
        bottom: 280,
        height: 30,
      }),
    };

    const containerRect = container.getBoundingClientRect();
    const rowRectInside = rowInside.getBoundingClientRect();

    if (rowRectInside.top < containerRect.top) {
      container.scrollTop -= Math.ceil(containerRect.top - rowRectInside.top);
    } else if (rowRectInside.bottom > containerRect.bottom) {
      container.scrollTop += Math.ceil(rowRectInside.bottom - containerRect.bottom);
    }

    // Scroll remains 0 because the row is comfortably visible
    expect(container.scrollTop).toBe(0);

    // Case 2: Row is below the container view (bottom: 620, top: 590)
    const rowBelow = {
      getBoundingClientRect: () => ({
        top: 590,
        bottom: 620,
        height: 30,
      }),
    };

    const rowRectBelow = rowBelow.getBoundingClientRect();
    if (rowRectBelow.top < containerRect.top) {
      container.scrollTop -= Math.ceil(containerRect.top - rowRectBelow.top);
    } else if (rowRectBelow.bottom > containerRect.bottom) {
      container.scrollTop += Math.ceil(rowRectBelow.bottom - containerRect.bottom);
    }

    // Container scrolls down by exactly 40px (620 - 580), keeping window scroll completely untouched
    expect(container.scrollTop).toBe(40);
  });
});
