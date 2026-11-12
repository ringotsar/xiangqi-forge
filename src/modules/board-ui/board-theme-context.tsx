/**
 * Provides selected board and piece themes to board-rendering descendants.
 *
 * @remarks
 * Theme state and local persistence are isolated from game rules and move state.
 *
 * @packageDocumentation
 */
import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  BoardTheme,
  PieceTheme,
  BoardPieceThemeState,
  ThemeCategory,
  DEFAULT_THEME_STATE,
  BOARD_THEMES,
  PIECE_THEMES,
  ALL_PRESETS,
  getBoardTheme,
  getPieceTheme,
  loadStoredBoardPieceTheme,
  saveStoredBoardPieceTheme,
  loadStoredShowCoordinates,
  saveStoredShowCoordinates,
} from './themes';
import { PieceStyleMode } from './types';

/** Board and piece theme state provided to board-rendering components. */
export interface BoardPieceThemeContextValue {
  themeState: BoardPieceThemeState;
  currentBoardTheme: BoardTheme;
  currentPieceTheme: PieceTheme;
  styleMode: PieceStyleMode;
  showCoordinates: boolean;
  setShowCoordinates: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCoordinates: () => void;
  isPopoverOpen: boolean;
  openPopover: () => void;
  closePopover: () => void;
  togglePopover: () => void;
  setPreset: (presetId: string) => void;
  setBoardTheme: (boardThemeId: string) => void;
  setPieceTheme: (pieceThemeId: string) => void;
  setCategory: (category: ThemeCategory) => void;
}

/** Context containing the active board and piece theme configuration. */
export const BoardPieceThemeContext = createContext<BoardPieceThemeContextValue | null>(null);

/** Provides board and piece theme state to its descendants. */
export const BoardPieceThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [themeState, setThemeState] = useState<BoardPieceThemeState>(() =>
    loadStoredBoardPieceTheme()
  );
  const [showCoordinates, setShowCoordinates] = useState<boolean>(() =>
    loadStoredShowCoordinates()
  );
  const [isPopoverOpen, setIsPopoverOpen] = useState<boolean>(false);

  // Sync to localStorage whenever state changes
  useEffect(() => {
    saveStoredBoardPieceTheme(themeState);
  }, [themeState]);

  useEffect(() => {
    saveStoredShowCoordinates(showCoordinates);
  }, [showCoordinates]);

  const currentBoardTheme = useMemo(
    () => getBoardTheme(themeState.boardThemeId),
    [themeState.boardThemeId]
  );

  const currentPieceTheme = useMemo(
    () => getPieceTheme(themeState.pieceThemeId),
    [themeState.pieceThemeId]
  );

  const styleMode: PieceStyleMode = currentPieceTheme.styleMode;

  const openPopover = useCallback(() => setIsPopoverOpen(true), []);
  const closePopover = useCallback(() => setIsPopoverOpen(false), []);
  const togglePopover = useCallback(
    () => setIsPopoverOpen((prev) => !prev),
    []
  );

  const toggleCoordinates = useCallback(
    () => setShowCoordinates((prev) => !prev),
    []
  );

  const setPreset = useCallback((presetId: string) => {
    const preset = ALL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setThemeState({
      category: preset.category,
      presetId: preset.id,
      boardThemeId: preset.boardThemeId,
      pieceThemeId: preset.pieceThemeId,
    });
  }, []);

  const setBoardTheme = useCallback((boardThemeId: string) => {
    if (!BOARD_THEMES[boardThemeId]) return;
    setThemeState((prev) => ({
      category: 'personalized',
      presetId: null,
      boardThemeId,
      pieceThemeId: prev.pieceThemeId,
    }));
  }, []);

  const setPieceTheme = useCallback((pieceThemeId: string) => {
    if (!PIECE_THEMES[pieceThemeId]) return;
    setThemeState((prev) => ({
      category: 'personalized',
      presetId: null,
      boardThemeId: prev.boardThemeId,
      pieceThemeId,
    }));
  }, []);

  const setCategory = useCallback((category: ThemeCategory) => {
    setThemeState((prev) => {
      if (category === 'personalized') {
        return {
          ...prev,
          category: 'personalized',
          presetId: null,
        };
      }
      // If switching to Chinese, Western or Fantasy, select the first preset of that category if not already in it
      const categoryPresets = ALL_PRESETS.filter((p) => p.category === category);
      const matchingPreset = categoryPresets.find((p) => p.id === prev.presetId);
      if (matchingPreset) {
        return {
          ...prev,
          category,
        };
      }
      const firstPreset = categoryPresets[0];
      if (firstPreset) {
        return {
          category,
          presetId: firstPreset.id,
          boardThemeId: firstPreset.boardThemeId,
          pieceThemeId: firstPreset.pieceThemeId,
        };
      }
      return prev;
    });
  }, []);

  const value: BoardPieceThemeContextValue = useMemo(
    () => ({
      themeState,
      currentBoardTheme,
      currentPieceTheme,
      styleMode,
      showCoordinates,
      setShowCoordinates,
      toggleCoordinates,
      isPopoverOpen,
      openPopover,
      closePopover,
      togglePopover,
      setPreset,
      setBoardTheme,
      setPieceTheme,
      setCategory,
    }),
    [
      themeState,
      currentBoardTheme,
      currentPieceTheme,
      styleMode,
      showCoordinates,
      toggleCoordinates,
      isPopoverOpen,
      openPopover,
      closePopover,
      togglePopover,
      setPreset,
      setBoardTheme,
      setPieceTheme,
      setCategory,
    ]
  );

  return (
    <BoardPieceThemeContext.Provider value={value}>
      {children}
    </BoardPieceThemeContext.Provider>
  );
};

/** Reads the active board and piece theme from the nearest provider. */
export const useBoardPieceTheme = (): BoardPieceThemeContextValue => {
  const context = useContext(BoardPieceThemeContext);
  if (!context) {
    // Provide a safe fallback for tests or components rendered outside provider
    return {
      themeState: { ...DEFAULT_THEME_STATE },
      currentBoardTheme: getBoardTheme(DEFAULT_THEME_STATE.boardThemeId),
      currentPieceTheme: getPieceTheme(DEFAULT_THEME_STATE.pieceThemeId),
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
  }
  return context;
};
