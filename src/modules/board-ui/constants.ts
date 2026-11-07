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
