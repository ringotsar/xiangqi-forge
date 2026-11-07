import { z } from 'zod';

export const ThemeModeSchema = z.enum(['light', 'dark', 'system']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export type ResolvedTheme = 'light' | 'dark';

export interface ThemeOptionInfo {
  mode: ThemeMode;
  labelKey: 'header.themeLight' | 'header.themeDark' | 'header.themeSystem';
  defaultLabel: string;
  description: string;
}

export interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
  availableThemes: ThemeOptionInfo[];
}
