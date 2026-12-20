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
    it('should apply generous side margins (marginX = 68) giving 584px width for breathing room', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          showCoordinates: true,
        }),
      );

      // SVG viewBox should reflect the updated width 584 and height 640
      expect(html).toContain('viewBox="0 0 584 640"');
      // Aspect ratio wrapper should match 584 / 640
      expect(html).toContain('aspect-ratio:584 / 640');

      // Clickable intersection at col 0, row 0 must start at x = marginX (68)
      // row 0 in red view is bottom: 68 + 9 * 56 = 572
      expect(html).toContain('data-testid="intersection-0-0" cx="68" cy="572"');

      // Clickable intersection at col 8, row 0 must be at x = 68 + 8 * 56 = 516 (584 - 68)
      expect(html).toContain('data-testid="intersection-8-0" cx="516" cy="572"');

      // Check outer board border rect is rendered with width 584 - 24 = 560, height 640 - 24 = 616
      expect(html).toContain('width="560" height="616"');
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

      expect(html).toContain(`viewBox="0 0 ${expectedWidth} 640"`);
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

      // Container group exists
      expect(html).toContain('data-testid="board-coordinates"');

      // All 9 column indices must be present
      for (let c = 0; c < 9; c++) {
        expect(html).toContain(`data-testid="coord-col-${c}"`);
      }

      // All 10 row indices must be present in the lateral margins
      for (let r = 0; r < 10; r++) {
        expect(html).toContain(`data-testid="coord-row-${r}"`);
      }

      // Check row numbers 1 to 10 are rendered in text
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

      // In Red view, row 0 (rank 1) is at y = 572 + 4 = 576
      expect(redHtml).toContain('y="576" text-anchor="middle" font-size="12" font-weight="600">1<');
      // In Black view, row 0 (rank 1) is at y = 68 + 4 = 72 (top)
      expect(blackHtml).toContain(
        'y="72" text-anchor="middle" font-size="12" font-weight="600">1<',
      );

      // Verify column coordinates sit well outside pieces in top margin (y=35) and bottom margin (y=611)
      expect(redHtml).toContain('y="35"');
      expect(redHtml).toContain('y="611"');
      expect(blackHtml).toContain('y="35"');
      expect(blackHtml).toContain('y="611"');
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
