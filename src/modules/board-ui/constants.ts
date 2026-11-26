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
    minOpacity: 0.2,
    maxOpacity: 0.42,
  },
  dark: {
    minOpacity: 0.32,
    maxOpacity: 0.6,
  },
} as const;
