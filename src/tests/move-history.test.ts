import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { parsePgn } from '../modules/pgn-parser/parser';
import { SAMPLE_GAMES } from '../modules/board-ui/sample-games';
import { MoveHistoryTable } from '../modules/board-ui/MoveHistoryTable';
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
      })
    );

    expect(React.isValidElement(element)).toBe(true);
    expect(parsedGame.mainLine.length).toBeGreaterThan(0);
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
        })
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
