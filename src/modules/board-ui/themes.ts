/**
 * Exposes board/piece theme catalogs from `@xiangqi-forge/design` alongside web persistence.
 *
 * @remarks
 * Pure theme definitions, presets, capabilities, and lookup resolvers live in
 * `@xiangqi-forge/design`. This module keeps the browser preference storage
 * validation and persistence adapters until `KeyValueStorage` (`C-03`) lands.
 *
 * @packageDocumentation
 */
import { ALL_PRESETS, BOARD_THEMES, PIECE_THEMES } from '@xiangqi-forge/design/themes';
import type { BoardPieceThemeState } from '@xiangqi-forge/design/themes';
import {
  DEFAULT_THEME_CONFIGURATION,
  SHOW_COORDINATES_PREFERENCE,
  THEME_CONFIGURATION_PREFERENCE,
} from '../preferences/registry';
import {
  getPreferenceStorage,
  loadPreference,
  savePreference,
} from '../preferences/preference-storage';

export {
  ALL_PRESETS,
  BOARD_THEMES,
  CHINESE_PRESETS,
  CLASSIC_WOOD_BOARD,
  CRIMSON_BOARD_OVERLAY_TOKENS,
  DARK_BOARD_OVERLAY_TOKENS,
  DEFAULT_BOARD_OVERLAY_TOKENS,
  DEFAULT_PIECE_THEME,
  FANTASY_PRESETS,
  LIGHT_BOARD_OVERLAY_TOKENS,
  MEDIUM_BOARD_OVERLAY_TOKENS,
  PIECE_THEMES,
  WARM_DARK_BOARD_OVERLAY_TOKENS,
  WESTERN_PRESETS,
  computeContrastRatio,
  computeRelativeLuminance,
  getBoardTheme,
  getBoardThemeCapabilities,
  getPieceTheme,
  getPieceThemeCapabilities,
  getPreset,
  resolveBoardOverlayTokens,
} from '@xiangqi-forge/design/themes';

export type {
  BoardOverlayTokens,
  BoardPieceThemeState,
  BoardTheme,
  OverlayColorPair,
  PieceStyleMode,
  PieceTheme,
  ThemeCategory,
  ThemeFeatureCapability,
  ThemePreset,
} from '@xiangqi-forge/design/themes';

/* ==========================================================================
   DEFAULT STATE & WEB PERSISTENCE
   ========================================================================== */

/**
 * Board and piece appearance used when nothing valid is stored.
 *
 * @remarks
 * The default is declared once, in the preference registry, so the portability
 * inventory and the board UI cannot disagree about it.
 */
export const DEFAULT_THEME_STATE: BoardPieceThemeState = { ...DEFAULT_THEME_CONFIGURATION };

/** Local-storage key for the selected board and piece themes. */
export const BOARD_PIECE_THEME_STORAGE_KEY = THEME_CONFIGURATION_PREFERENCE.storageKey;
/** Local-storage key for board-coordinate visibility. */
export const BOARD_SHOW_COORDINATES_STORAGE_KEY = SHOW_COORDINATES_PREFERENCE.storageKey;

/**
 * Returns the shared preference storage (browser store or memory fallback).
 *
 * @remarks
 * Board appearance keeps its own validation — an unknown board, piece or preset
 * id degrades to its default — but the storage plumbing is the shared one.
 */
export const getThemeStorage = getPreferenceStorage;

/** Loads and validates the stored theme selection, defaulting on malformed data. */
export function loadStoredBoardPieceTheme(): BoardPieceThemeState {
  try {
    const raw = getThemeStorage().getItem(BOARD_PIECE_THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_STATE };
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      (parsed.category === 'chinese' ||
        parsed.category === 'western' ||
        parsed.category === 'fantasy' ||
        parsed.category === 'personalized') &&
      typeof parsed.boardThemeId === 'string' &&
      BOARD_THEMES[parsed.boardThemeId] &&
      typeof parsed.pieceThemeId === 'string' &&
      PIECE_THEMES[parsed.pieceThemeId]
    ) {
      return {
        category: parsed.category,
        // Preset ids are validated against the built-in catalog, the same way
        // boardThemeId/pieceThemeId are: an unknown persisted id would key a
        // missing `themeModal.presets.<id>.*` translation entry.
        presetId:
          typeof parsed.presetId === 'string' && ALL_PRESETS.some((p) => p.id === parsed.presetId)
            ? parsed.presetId
            : null,
        boardThemeId: parsed.boardThemeId,
        pieceThemeId: parsed.pieceThemeId,
      };
    }
  } catch {
    // Fall back to default on error
  }
  return { ...DEFAULT_THEME_STATE };
}

/** Persists the active board and piece theme selection. */
export function saveStoredBoardPieceTheme(state: BoardPieceThemeState): void {
  try {
    getThemeStorage().setItem(BOARD_PIECE_THEME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or disabled storage errors
  }
}

/** Loads the coordinate-visibility preference, defaulting to visible. */
export function loadStoredShowCoordinates(): boolean {
  return loadPreference(SHOW_COORDINATES_PREFERENCE);
}

/** Persists whether board coordinates should be displayed. */
export function saveStoredShowCoordinates(show: boolean): void {
  savePreference(SHOW_COORDINATES_PREFERENCE, show);
}
