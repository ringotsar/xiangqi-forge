/**
 * Defines the validated theme preference and context value contracts.
 *
 * @remarks
 * These types describe application color mode only; board and piece palettes
 * belong to the board UI theme catalog.
 *
 * @packageDocumentation
 */
import { z } from 'zod';

/** Validates explicit and system-following theme preferences. */
export const ThemeModeSchema = z.enum(['light', 'dark', 'system']);
/** User-selected theme mode inferred from {@link ThemeModeSchema}. */
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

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
