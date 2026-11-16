/**
 * Defines board animation timing values shared by board UI components.
 *
 * @remarks
 * These presentation constants must not be used to determine game or clock
 * progression.
 *
 * @packageDocumentation
 */
/**
 * Configuration constants for Xiangqi board animations and visual dynamics.
 */

/**
 * Durée de l'animation d'inversion de perspective ("Vue Rouge" / "Vue Noir").
 * Vitesse réduite d'environ 40% par rapport aux 400ms initiaux pour un déplacement plus doux :
 * Vitesse v = distance / temps => temps = 400ms / 0.60 ≈ 660ms.
 */
export const PERSPECTIVE_FLIP_DURATION_MS = 660;

/**
 * Durée de l'animation de déplacement d'un coup unique (coup joué, Suivant, Précédent, Lecture auto).
 */
export const MOVE_ANIMATION_DURATION_MS = 280;

/**
 * Configuration constants for the evaluation graph fill gradient.
 *
 * @remarks
 * Controls how quickly the leading player's color appears and its maximum density:
 * - `minOpacity`: Base opacity immediately as a player gains advantage (near the zero axis).
 *   A higher value makes the leader's color appear faster on modest advantages.
 * - `maxOpacity`: Peak opacity reached at maximum advantage (+/- 6 pawns).
 * Calibrated separately for light and dark themes to ensure optimal legibility.
 */
export const EVALUATION_GRAPH_GRADIENT = {
  light: {
    minOpacity: 0.20,
    maxOpacity: 0.42,
  },
  dark: {
    minOpacity: 0.32,
    maxOpacity: 0.60,
  },
} as const;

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
