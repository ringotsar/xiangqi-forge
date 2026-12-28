/**
 * Tests board geometry, coordinate visibility, perspective, and saved display preferences.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import {
  BOARD_SHOW_COORDINATES_STORAGE_KEY,
  loadStoredShowCoordinates,
  saveStoredShowCoordinates,
  getThemeStorage,
  getBoardTheme,
  getPieceTheme,
} from '../modules/board-ui/themes';
import {
  BoardPieceThemeContext,
  BoardPieceThemeContextValue,
} from '../modules/board-ui/board-theme-context';
import { GameControls } from '../modules/board-ui/GameControls';
import { ThemeSelector } from '../modules/board-ui/ThemeSelector';
import { LanguageProvider } from '../modules/i18n';

/** Renders under the interface-language provider: these assertions read the French UI. */
const renderWithLanguage = (element: React.ReactElement): string =>
  ReactDOMServer.renderToString(React.createElement(LanguageProvider, null, element));

describe('Xiangqi Board Side Margins & Coordinate Display Options', () => {
  beforeEach(() => {
    getThemeStorage().clear?.();
  });

  describe('Storage Persistence for Coordinates Visibility', () => {
    it('should default to true when no value is stored in localStorage', () => {
      expect(loadStoredShowCoordinates()).toBe(true);
    });

    it('should save and load false correctly', () => {
      saveStoredShowCoordinates(false);
      expect(getThemeStorage().getItem(BOARD_SHOW_COORDINATES_STORAGE_KEY)).toBe('false');
      expect(loadStoredShowCoordinates()).toBe(false);
    });

    it('should save and load true correctly', () => {
      saveStoredShowCoordinates(false);
      expect(loadStoredShowCoordinates()).toBe(false);

      saveStoredShowCoordinates(true);
      expect(getThemeStorage().getItem(BOARD_SHOW_COORDINATES_STORAGE_KEY)).toBe('true');
      expect(loadStoredShowCoordinates()).toBe(true);
    });
  });

  describe('Board Side Margins & Geometry', () => {
    // PMB-03 (decision D1 = B): the picture margin shrinks 68 -> 36 and every
    // coordinate number moves OUT of the SVG into HTML gutters. The grid
    // fraction grows 448/584 (76.7%) -> 448/520 (86.2%): at the same rendered
    // width a cell gains +12.3% linear size (~34px -> ~38px on a 390px phone).
    it('should apply the tight PMB-03 margins (marginX = 36) giving a 520px width', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          showCoordinates: true,
        }),
      );

      // SVG viewBox should reflect the updated width 520 and height 576
      expect(html).toContain('viewBox="0 0 520 576"');
      // Aspect ratio should match 520 / 576
      expect(html).toContain('aspect-ratio:520 / 576');

      // Clickable intersection at col 0, row 0 must start at x = marginX (36)
      // row 0 in red view is bottom: 36 + 9 * 56 = 540
      expect(html).toContain('data-testid="intersection-0-0" cx="36" cy="540"');

      // Clickable intersection at col 8, row 0 must be at x = 36 + 8 * 56 = 484 (520 - 36)
      expect(html).toContain('data-testid="intersection-8-0" cx="484" cy="540"');

      // Single outer frame at inset 28 (user correction, 2026-12-28):
      // width 520 - 56 = 464, height 576 - 56 = 520, ~4 CSS px from the grid
      // lines at the 390 px reference (5.5 SVG units edge-to-edge).
      expect(html).toContain('width="464" height="520"');
    });

    it('should allow custom side margins via marginX prop', () => {
      const game = new XiangqiGame();
      const customMarginX = 80;
      const expectedWidth = customMarginX * 2 + 8 * 56; // 160 + 448 = 608

      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          marginX: customMarginX,
          showCoordinates: true,
        }),
      );

      expect(html).toContain(`viewBox="0 0 ${expectedWidth} 576"`);
      expect(html).toContain(`data-testid="intersection-0-0" cx="${customMarginX}"`);
    });
  });

  describe('Row & Column Coordinates Visibility Option', () => {
    it('should render both row (1-10) and column (1-9) coordinate numbers when showCoordinates is true', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          showCoordinates: true,
        }),
      );

      // HTML gutter wrapper exists, and the labels are NOT inside the SVG any more
      expect(html).toContain('data-testid="board-coordinates"');
      expect(html).toContain('data-testid="board-coord-files-top"');
      expect(html).toContain('data-testid="board-coord-files-bottom"');
      expect(html).toContain('data-testid="board-coord-ranks-left"');
      // Right-hand ranks removed by explicit user request (2026-12-28).
      expect(html).not.toContain('data-testid="board-coord-ranks-right"');

      // All 9 column indices must be present
      for (let c = 0; c < 9; c++) {
        expect(html).toContain(`data-testid="coord-col-${c}"`);
      }

      // All 10 row indices must be present in the lateral margins
      for (let r = 0; r < 10; r++) {
        expect(html).toContain(`data-testid="coord-row-${r}"`);
      }

      // Bottom file copies keep their own testids; no right rank copy exists.
      expect(html).toContain('data-testid="coord-col-bottom-0"');
      expect(html).not.toContain('data-testid="coord-row-right-');

      // Check row numbers 1 to 10 are rendered as HTML text
      expect(html).toContain('>1<');
      expect(html).toContain('>5<');
      expect(html).toContain('>10<');
    });

    it('should hide all coordinate numbers when showCoordinates is false', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          showCoordinates: false,
        }),
      );

      // Container group and testids must not be rendered
      expect(html).not.toContain('data-testid="board-coordinates"');
      expect(html).not.toContain('data-testid="coord-col-0"');
      expect(html).not.toContain('data-testid="coord-row-0"');
    });

    const fileLabels = (html: string, prefix: string): number[] =>
      [...html.matchAll(new RegExp(`data-testid="${prefix}-(\\d+)"[^>]*>(\\d+)</span>`, 'g'))].map(
        (m) => Number(m[2]),
      );

    it('should repeat the same file number at top and bottom of each column (user bug report)', () => {
      const game = new XiangqiGame();
      const render = (isFlipped: boolean) =>
        renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            isFlipped,
            showCoordinates: true,
          }),
        );
      const redHtml = render(false);
      const blackHtml = render(true);

      const ascending = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      const descending = [...ascending].reverse();
      // Red view: 1 -> 9 left-to-right, identical above and below.
      expect(fileLabels(redHtml, 'coord-col')).toEqual(ascending);
      expect(fileLabels(redHtml, 'coord-col-bottom')).toEqual(ascending);
      // Black view: the whole sequence mirrors, but top still matches bottom.
      expect(fileLabels(blackHtml, 'coord-col')).toEqual(descending);
      expect(fileLabels(blackHtml, 'coord-col-bottom')).toEqual(descending);
    });

    it('should maintain consistent row coordinates when board is flipped', () => {
      const game = new XiangqiGame();
      const redHtml = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          isFlipped: false,
          showCoordinates: true,
        }),
      );

      const blackHtml = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          isFlipped: true,
          showCoordinates: true,
        }),
      );

      // Both must render 10 rows and 9 columns
      for (let r = 0; r < 10; r++) {
        expect(redHtml).toContain(`data-testid="coord-row-${r}"`);
        expect(blackHtml).toContain(`data-testid="coord-row-${r}"`);
      }

      // HTML gutters: rank 1 (row 0) sits at 540/576 = 93.75% in Red view
      // (bottom) and 36/576 = 6.25% in Black view (top).
      expect(redHtml).toContain('top:93.75%');
      expect(blackHtml).toContain('top:6.25%');

      // Screen column 0 sits at 36/520 = 6.923...% from the left in both
      // views; the gutter positions are percentages of the SVG edges.
      expect(redHtml).toContain('left:6.923076923076923%');
      expect(blackHtml).toContain('left:6.923076923076923%');

      // Gutters are decorative for assistive tech.
      expect(redHtml).toContain('aria-hidden="true"');
    });
  });

  describe('GameControls & ThemeSelector Coordinates Toggle Controls', () => {
    it('should render coordinate toggle button in GameControls with active state', () => {
      const mockContextValue: BoardPieceThemeContextValue = {
        themeState: {
          category: 'chinese',
          presetId: 'chinese-classic',
          boardThemeId: 'classic-wood',
          pieceThemeId: 'traditional-wood',
        },
        currentBoardTheme: getBoardTheme('classic-wood'),
        currentPieceTheme: getPieceTheme('traditional-wood'),
        styleMode: 'traditional',
        showCoordinates: true,
        setShowCoordinates: () => {},
        toggleCoordinates: () => {},
        isPopoverOpen: false,
        openPopover: () => {},
        closePopover: () => {},
        togglePopover: () => {},
        setPreset: () => {},
        setBoardTheme: () => {},
        setPieceTheme: () => {},
        setCategory: () => {},
      };

      const html = renderWithLanguage(
        React.createElement(
          BoardPieceThemeContext.Provider,
          { value: mockContextValue },
          React.createElement(GameControls, {
            currentPly: 0,
            totalPlies: 20,
            isPlaying: false,
            isFlipped: false,
            styleMode: 'traditional',
            onFirst: () => {},
            onPrev: () => {},
            onTogglePlay: () => {},
            onNext: () => {},
            onLast: () => {},
            onFlip: () => {},
          }),
        ),
      );

      expect(html).toContain('data-testid="btn-toggle-coordinates"');
      expect(html).toContain('Coordonnées');
      expect(html).toContain('Masquer les coordonnées');
    });

    it('should render coordinate toggle switch in ThemeSelector appearance modal', () => {
      const mockContextValue: BoardPieceThemeContextValue = {
        themeState: {
          category: 'chinese',
          presetId: 'chinese-classic',
          boardThemeId: 'classic-wood',
          pieceThemeId: 'traditional-wood',
        },
        currentBoardTheme: getBoardTheme('classic-wood'),
        currentPieceTheme: getPieceTheme('traditional-wood'),
        styleMode: 'traditional',
        showCoordinates: true,
        setShowCoordinates: () => {},
        toggleCoordinates: () => {},
        isPopoverOpen: true,
        openPopover: () => {},
        closePopover: () => {},
        togglePopover: () => {},
        setPreset: () => {},
        setBoardTheme: () => {},
        setPieceTheme: () => {},
        setCategory: () => {},
      };

      const html = renderWithLanguage(
        React.createElement(
          BoardPieceThemeContext.Provider,
          { value: mockContextValue },
          React.createElement(ThemeSelector, null),
        ),
      );

      expect(html).toContain('data-testid="theme-toggle-coordinates"');
      expect(html).toContain('role="switch"');
      expect(html).toContain('aria-checked="true"');
      expect(html).toContain('Numéros ligne/colonne');
    });
  });
});
