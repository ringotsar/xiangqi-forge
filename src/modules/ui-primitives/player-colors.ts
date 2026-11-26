/**
 * Player colour tokens shared by the board, the review windows and the game overlays.
 *
 * @remarks
 * These tokens carry no dependency on React, on the board rendering or on any game
 * module: they are the single source of truth for the Red and Black identities, and
 * living here rather than in `board-ui` is what keeps `game-review`, `game-mode` and
 * `solo-game` from importing the board module. `board-ui` and those modules both
 * depend on this file, and it depends on nothing.
 *
 * @packageDocumentation
 */
/**
 * Visual styling constants for the Red player UI indicators.
 *
 * @remarks
 * Centralizes the classic Red player theme color (#dc2626) for evaluation and board indicators,
 * with an optimized vibrant coral red (#ef4444) in dark mode.
 */
export const RED_PLAYER_COLOR = {
  /** Primary hex color code. */
  hex: '#dc2626',
  /** RGB channel values: [r, g, b]. */
  rgb: [220, 38, 38] as const,
  /** Generates a CSS rgba string using the centralized RGB channels. */
  rgba: (alpha: number): string => `rgba(220, 38, 38, ${alpha})`,
  /** Vibrant red for dark theme contrast. */
  darkHex: '#ef4444',
  /** Dark theme RGB channel values. */
  darkRgb: [239, 68, 68] as const,
  /** Generates a CSS rgba string for dark theme. */
  darkRgba: (alpha: number): string => `rgba(239, 68, 68, ${alpha})`,
} as const;

/**
 * Visual styling constants for the Black player and Black advantage UI indicators.
 *
 * @remarks
 * Centralizes the muted slate-blue theme color (#56799c) across the UI to
 * differentiate Black's moves, evaluation curves, and indicators without visual
 * collision against default neutral backgrounds, with an elevated tone (#6c93b9)
 * for dark mode.
 */
export const BLACK_PLAYER_COLOR = {
  /** Primary hex color code. */
  hex: '#56799c',
  /** RGB channel values: [r, g, b]. */
  rgb: [86, 121, 156] as const,
  /** Generates a CSS rgba string using the centralized RGB channels. */
  rgba: (alpha: number): string => `rgba(86, 121, 156, ${alpha})`,
  /** Vibrant slate-blue for dark theme contrast. */
  darkHex: '#6c93b9',
  /** Dark theme RGB channel values. */
  darkRgb: [108, 147, 185] as const,
  /** Generates a CSS rgba string for dark theme. */
  darkRgba: (alpha: number): string => `rgba(108, 147, 185, ${alpha})`,
  /** Pre-composed inline style for highlighted / selected active move buttons and badges. */
  activeStyle: {
    backgroundColor: 'rgba(86, 121, 156, 0.2)',
    borderColor: 'rgba(86, 121, 156, 0.6)',
  },
  /** Pre-composed inline style for move annotation callout containers. */
  commentStyle: {
    backgroundColor: 'rgba(86, 121, 156, 0.1)',
    borderLeftColor: '#56799c',
  },
} as const;
