/**
 * Defines the theme-mode preference contract: the accepted values and their validator.
 *
 * @remarks
 * This file lives in `preferences` rather than in `theme` because the preference
 * registry (`registry.ts`) must describe the preference before any theme code exists.
 * Reading it from `theme` closed a folder cycle `theme` → `preferences` → `theme`;
 * `theme/types.ts` re-exports what is here, so nothing else had to move.
 *
 * @packageDocumentation
 */
import { z } from 'zod';

/** Validates explicit and system-following theme preferences. */
export const ThemeModeSchema = z.enum(['light', 'dark', 'system']);

/** User-selected theme mode inferred from {@link ThemeModeSchema}. */
export type ThemeMode = z.infer<typeof ThemeModeSchema>;
