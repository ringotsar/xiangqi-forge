/**
 * Tests theme presets, custom board-piece pairings, localization, and persisted selections.
 *
 * @packageDocumentation
 */
import { describe, it, expect, beforeEach, beforeAll } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  BOARD_THEMES,
  PIECE_THEMES,
  CHINESE_PRESETS,
  WESTERN_PRESETS,
  FANTASY_PRESETS,
  ALL_PRESETS,
  DEFAULT_THEME_STATE,
  BOARD_PIECE_THEME_STORAGE_KEY,
  getBoardTheme,
  getBoardThemeCapabilities,
  getPieceTheme,
  getPieceThemeCapabilities,
  getPreset,
  loadStoredBoardPieceTheme,
  saveStoredBoardPieceTheme,
  getThemeStorage,
  BoardPieceThemeState,
} from '../modules/board-ui/themes';
import { ThemeSelector } from '../modules/board-ui/ThemeSelector';

/** Renders under the interface-language provider: these assertions read the French UI. */
const renderWithLanguage = (element: React.ReactElement): string =>
  ReactDOMServer.renderToString(React.createElement(LanguageProvider, null, element));
import {
  BoardPieceThemeContext,
  BoardPieceThemeContextValue,
} from '../modules/board-ui/board-theme-context';
import { LanguageProvider, saveStoredLanguage, getLanguageStorage } from '../modules/i18n';
import { loadDictionary } from '../modules/i18n/dictionary-loader';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

describe('Board & Piece Theme Selector (Chinese, Western, Personalized)', () => {
  /**
   * One test stores German as the boot language and reads the German UI back through
   * the provider. The provider renders the boot language only when its dictionary is
   * already cached, and `renderToString` runs no effects to retry a pending language.
   * The dom setup preloads French only; this suite warms exactly the language it
   * asserts through the provider. (The all-language loop below reads the statically
   * imported `TRANSLATIONS` table and needs no cache.)
   */
  beforeAll(() => loadDictionary('de'));

  beforeEach(() => {
    getThemeStorage().clear?.();
    getLanguageStorage().clear?.();
  });

  describe('Theme Categorization & Presets', () => {
    it('should have multiple presets in Chinese category', () => {
      expect(CHINESE_PRESETS.length).toBeGreaterThanOrEqual(3);
      for (const preset of CHINESE_PRESETS) {
        expect(preset.category).toBe('chinese');
        expect(preset.name).toBeTruthy();
        expect(preset.description).toBeTruthy();
        expect(BOARD_THEMES[preset.boardThemeId]).toBeDefined();
        expect(PIECE_THEMES[preset.pieceThemeId]).toBeDefined();
      }
    });

    it('should have multiple presets in Western category', () => {
      expect(WESTERN_PRESETS.length).toBeGreaterThanOrEqual(3);
      for (const preset of WESTERN_PRESETS) {
        expect(preset.category).toBe('western');
        expect(preset.name).toBeTruthy();
        expect(preset.description).toBeTruthy();
        expect(BOARD_THEMES[preset.boardThemeId]).toBeDefined();
        expect(PIECE_THEMES[preset.pieceThemeId]).toBeDefined();
      }
    });

    it('should have presets in Fantasy category including child drawing theme', () => {
      expect(FANTASY_PRESETS.length).toBeGreaterThanOrEqual(1);
      for (const preset of FANTASY_PRESETS) {
        expect(preset.category).toBe('fantasy');
        expect(preset.name).toBeTruthy();
        expect(preset.description).toBeTruthy();
        expect(BOARD_THEMES[preset.boardThemeId]).toBeDefined();
        expect(PIECE_THEMES[preset.pieceThemeId]).toBeDefined();
      }

      const childDrawing = FANTASY_PRESETS.find((p) => p.id === 'child-drawing');
      expect(childDrawing).toBeDefined();
      expect(childDrawing?.name).toBe("Dessin d'Enfant");
      expect(childDrawing?.boardThemeId).toBe('child-drawing-board');
      expect(childDrawing?.pieceThemeId).toBe('child-drawing-pieces');

      const board = BOARD_THEMES['child-drawing-board'];
      expect(board).toBeDefined();
      expect(board.category).toBe('fantasy');
      expect(board.isChildDrawing).toBe(true);
      expect(board.riverLabel?.left).toBe('RIVIÈRE');

      const pieces = PIECE_THEMES['child-drawing-pieces'];
      expect(pieces).toBeDefined();
      expect(pieces.category).toBe('fantasy');
      expect(pieces.styleMode).toBe('icons');
      expect(pieces.iconSet).toBe('child-drawing');
    });

    it('should guarantee every preset updates BOTH board theme AND pieces theme', () => {
      for (const preset of ALL_PRESETS) {
        const board = getBoardTheme(preset.boardThemeId);
        const pieces = getPieceTheme(preset.pieceThemeId);

        expect(board).toBeDefined();
        expect(board.bgGradient).toHaveLength(4);
        expect(board.boardBorder).toBeTruthy();
        expect(board.gridLine).toBeTruthy();

        expect(pieces).toBeDefined();
        expect(pieces.redDiscGradient).toHaveLength(4);
        expect(pieces.blackDiscGradient).toHaveLength(4);
        expect(pieces.redTextColor).toBeTruthy();
        expect(pieces.blackTextColor).toBeTruthy();
        expect(['traditional', 'western', 'icons']).toContain(pieces.styleMode);
      }
    });

    it('should retrieve presets with getPreset helper', () => {
      const p = getPreset('chinese-classic');
      expect(p).toBeDefined();
      expect(p?.name).toBe('Classique Dynastique');
      expect(getPreset('nonexistent_id')).toBeUndefined();
    });

    it('should translate every preset, board, and piece theme in all supported languages', () => {
      const languages = ['en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'] as const;

      for (const language of languages) {
        const themeTranslations = TRANSLATIONS[language].themeModal;

        for (const preset of ALL_PRESETS) {
          const translatedPreset = themeTranslations.presets[preset.id];
          expect(translatedPreset?.name, `${language}: ${preset.id} name`).toBeTruthy();
          expect(
            translatedPreset?.description,
            `${language}: ${preset.id} description`,
          ).toBeTruthy();
          expect(translatedPreset?.name).not.toBe(
            TRANSLATIONS.fr.themeModal.presets[preset.id]?.name,
          );
          expect(translatedPreset?.description).not.toBe(
            TRANSLATIONS.fr.themeModal.presets[preset.id]?.description,
          );
        }

        for (const board of Object.values(BOARD_THEMES)) {
          const translatedBoard = themeTranslations.boards[board.id];
          expect(translatedBoard?.name, `${language}: ${board.id} board`).toBeTruthy();
          expect(translatedBoard?.name).not.toBe(TRANSLATIONS.fr.themeModal.boards[board.id]?.name);
        }

        for (const piece of Object.values(PIECE_THEMES)) {
          const translatedPiece = themeTranslations.pieces[piece.id];
          expect(translatedPiece?.name, `${language}: ${piece.id} pieces`).toBeTruthy();
          expect(translatedPiece?.name).not.toBe(TRANSLATIONS.fr.themeModal.pieces[piece.id]?.name);
        }
      }
    });
  });

  describe('Personalized Mode (Independent Board and Piece selection)', () => {
    it('should allow pairing any board theme with a different piece theme', () => {
      const customState: BoardPieceThemeState = {
        category: 'personalized',
        presetId: null,
        boardThemeId: 'slate-dark',
        pieceThemeId: 'traditional-wood',
      };

      const board = getBoardTheme(customState.boardThemeId);
      const piece = getPieceTheme(customState.pieceThemeId);

      expect(board.id).toBe('slate-dark');
      expect(piece.id).toBe('traditional-wood');
      expect(customState.category).toBe('personalized');
    });

    it('should allow pairing a Chinese board with Western icons pieces', () => {
      const customState: BoardPieceThemeState = {
        category: 'personalized',
        presetId: null,
        boardThemeId: 'imperial-jade',
        pieceThemeId: 'chess-icons',
      };

      const board = getBoardTheme(customState.boardThemeId);
      const piece = getPieceTheme(customState.pieceThemeId);

      expect(board.id).toBe('imperial-jade');
      expect(piece.id).toBe('chess-icons');
      expect(piece.styleMode).toBe('icons');
    });

    it('should offer complete palette of boards and pieces for personalization', () => {
      const boardKeys = Object.keys(BOARD_THEMES);
      const pieceKeys = Object.keys(PIECE_THEMES);

      expect(boardKeys.length).toBeGreaterThanOrEqual(8);
      expect(pieceKeys.length).toBeGreaterThanOrEqual(6);

      // Verify key boards exist
      expect(BOARD_THEMES['classic-wood']).toBeDefined();
      expect(BOARD_THEMES['bamboo']).toBeDefined();
      expect(BOARD_THEMES['ink-parchment']).toBeDefined();
      expect(BOARD_THEMES['imperial-jade']).toBeDefined();
      expect(BOARD_THEMES['walnut']).toBeDefined();
      expect(BOARD_THEMES['marble-white']).toBeDefined();
      expect(BOARD_THEMES['slate-dark']).toBeDefined();

      // Verify key piece styles exist
      expect(PIECE_THEMES['traditional-wood']).toBeDefined();
      expect(PIECE_THEMES['ink-calligraphy']).toBeDefined();
      expect(PIECE_THEMES['carved-jade']).toBeDefined();
      expect(PIECE_THEMES['western-wood']).toBeDefined();
      expect(PIECE_THEMES['chess-icons']).toBeDefined();
      expect(PIECE_THEMES['modern-flat']).toBeDefined();
    });
  });

  describe('Persistence & Fallback', () => {
    it('should return DEFAULT_THEME_STATE when storage is empty', () => {
      const state = loadStoredBoardPieceTheme();
      expect(state).toEqual(DEFAULT_THEME_STATE);
      expect(state.category).toBe('chinese');
      expect(state.boardThemeId).toBe('classic-wood');
      expect(state.pieceThemeId).toBe('traditional-wood');
    });

    it('should save and reload a Chinese preset', () => {
      const state: BoardPieceThemeState = {
        category: 'chinese',
        presetId: 'chinese-jade',
        boardThemeId: 'imperial-jade',
        pieceThemeId: 'carved-jade',
      };
      saveStoredBoardPieceTheme(state);
      expect(loadStoredBoardPieceTheme()).toEqual(state);
    });

    it('should save and reload a Western preset', () => {
      const state: BoardPieceThemeState = {
        category: 'western',
        presetId: 'western-tournament',
        boardThemeId: 'walnut',
        pieceThemeId: 'western-wood',
      };
      saveStoredBoardPieceTheme(state);
      expect(loadStoredBoardPieceTheme()).toEqual(state);
    });

    it('should save and reload a Fantasy preset', () => {
      const state: BoardPieceThemeState = {
        category: 'fantasy',
        presetId: 'child-drawing',
        boardThemeId: 'child-drawing-board',
        pieceThemeId: 'child-drawing-pieces',
      };
      saveStoredBoardPieceTheme(state);
      expect(loadStoredBoardPieceTheme()).toEqual(state);
    });

    it('should save and reload a personalized custom configuration', () => {
      const state: BoardPieceThemeState = {
        category: 'personalized',
        presetId: null,
        boardThemeId: 'red-lacquer',
        pieceThemeId: 'royal-marble',
      };
      saveStoredBoardPieceTheme(state);
      expect(loadStoredBoardPieceTheme()).toEqual(state);
    });

    it('should safely recover from corrupted storage data', () => {
      getThemeStorage().setItem(BOARD_PIECE_THEME_STORAGE_KEY, 'invalid_corrupted_json{{{');
      expect(loadStoredBoardPieceTheme()).toEqual(DEFAULT_THEME_STATE);

      getThemeStorage().setItem(
        BOARD_PIECE_THEME_STORAGE_KEY,
        JSON.stringify({ category: 'unknown_cat', boardThemeId: 'nonexistent' }),
      );
      expect(loadStoredBoardPieceTheme()).toEqual(DEFAULT_THEME_STATE);
    });
  });

  describe('Theme Visual Attributes Integrity', () => {
    it('should verify all board themes have high contrast colors and valid structure', () => {
      for (const board of Object.values(BOARD_THEMES)) {
        expect(board.bgGradient).toHaveLength(4);
        expect(board.boardBorder).toMatch(/^#|rgb/);
        expect(board.gridLine).toMatch(/^#|rgb/);
        expect(board.riverText).toMatch(/^#|rgb/);
        expect(board.palaceLine).toMatch(/^#|rgb/);
        expect(board.coordColor).toMatch(/^#|rgb/);
        expect(board.lastMoveHighlight).toBeTruthy();
        expect(board.checkAura).toBeTruthy();
      }
    });

    it('should verify all piece themes have valid colors, shadow, and style modes', () => {
      for (const piece of Object.values(PIECE_THEMES)) {
        expect(piece.redDiscGradient).toHaveLength(4);
        expect(piece.blackDiscGradient).toHaveLength(4);
        expect(piece.redRimColor).toMatch(/^#|rgb/);
        expect(piece.blackRimColor).toMatch(/^#|rgb/);
        expect(piece.redTextColor).toMatch(/^#|rgb/);
        expect(piece.blackTextColor).toMatch(/^#|rgb/);
        expect(piece.redTextShadow).toBeTruthy();
        expect(piece.blackTextShadow).toBeTruthy();
        expect(['traditional', 'western', 'icons']).toContain(piece.styleMode);
      }
    });
  });

  describe('Theme Selector Tab Navigation (No Auto-Selection on Tab Change)', () => {
    it('should render ThemeSelector with all tabs and not auto-select or mutate themes on navigation', () => {
      let presetSelected = false;
      let categorySelected = false;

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
        setPreset: () => {
          presetSelected = true;
        },
        setBoardTheme: () => {},
        setPieceTheme: () => {},
        setCategory: () => {
          categorySelected = true;
        },
      };

      const html = renderWithLanguage(
        React.createElement(
          BoardPieceThemeContext.Provider,
          { value: mockContextValue },
          React.createElement(ThemeSelector, null),
        ),
      );

      // Verify that the dialog is open and displays all tabs
      expect(html).toContain('Chinois');
      expect(html).toContain('Occidental');
      expect(html).toContain('Fantaisie');
      expect(html).toContain('Personnalisé');

      // Verify that rendering tabs did not trigger any preset or category selection
      expect(presetSelected).toBe(false);
      expect(categorySelected).toBe(false);
    });

    it('should render ThemeSelector in German with "Fantasie" tab and German strings', () => {
      saveStoredLanguage('de');
      const mockContextValue: BoardPieceThemeContextValue = {
        themeState: {
          category: 'fantasy',
          presetId: 'child-drawing',
          boardThemeId: 'child-drawing-board',
          pieceThemeId: 'child-drawing-pieces',
        },
        currentBoardTheme: getBoardTheme('child-drawing-board'),
        currentPieceTheme: getPieceTheme('child-drawing-pieces'),
        styleMode: 'icons',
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
          LanguageProvider,
          null,
          React.createElement(
            BoardPieceThemeContext.Provider,
            { value: mockContextValue },
            React.createElement(ThemeSelector, null),
          ),
        ),
      );

      // Verify German dialog header, tabs (including Fantasie), preset names, and footer
      expect(html).toContain('Designs &amp; Erscheinungsbild');
      expect(html).toContain('Chinesisch');
      expect(html).toContain('Westlich');
      expect(html).toContain('Fantasie');
      expect(html).toContain('Benutzerdefiniert');
      expect(html).toContain('Kinderzeichnung');
      expect(html).toContain('Fantasiewelten');
      expect(html).toContain('Anwenden &amp; Schließen');
    });
  });

  describe('Theme Feature Capabilities', () => {
    it('reports svg-filter for child-drawing board theme and custom-font for serif/display piece themes', () => {
      expect(getBoardThemeCapabilities(getBoardTheme('child-drawing-board'))).toEqual([
        'svg-filter',
      ]);
      expect(getBoardThemeCapabilities(getBoardTheme('classic-wood'))).toEqual([]);
      expect(getPieceThemeCapabilities(getPieceTheme('traditional-wood'))).toEqual(['custom-font']);
      expect(getPieceThemeCapabilities(getPieceTheme('chess-icons'))).toEqual([]);
    });
  });
});
