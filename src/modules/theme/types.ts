/**
 * Defines the validated theme preference and context value contracts.
 *
 * @remarks
 * These types describe application color mode only; board and piece palettes
 * belong to the board UI theme catalog.
 *
 * @packageDocumentation
 */
import { ThemeModeSchema, type ThemeMode } from '../preferences/theme-mode';

// The mode contract itself lives in `preferences` (see `preferences/theme-mode.ts`):
// this module re-exports it so the rest of the theme code keeps one import surface.
export { ThemeModeSchema, type ThemeMode };

/** Concrete appearance after resolving the user's theme preference. */
export type ResolvedTheme = 'light' | 'dark';

/** Label and description for a selectable theme preference. */
export interface ThemeOptionInfo {
  mode: ThemeMode;
  labelKey: 'header.themeLight' | 'header.themeDark' | 'header.themeSystem';
  defaultLabel: string;
  description: string;
}

/** Theme preference, resolved appearance, and update action shared by the provider. */
export interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  availableThemes: ThemeOptionInfo[];
}
