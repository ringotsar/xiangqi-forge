import { AiDifficultyConfig, AiDifficultyLevel, AiCustomSettings } from './types';

export const AI_DIFFICULTY_PRESETS: Record<Exclude<AiDifficultyLevel, 'custom'>, AiDifficultyConfig> = {
  easy: {
    id: 'easy',
    name: 'Facile',
    skillLevel: 3,
    depth: 4,
    movetimeMs: 1200,
    elo: 1200,
    description: 'Fait des erreurs occasionnelles, idéal pour s’initier aux pièges du Xiangqi.',
  },
  medium: {
    id: 'medium',
    name: 'Moyen',
    skillLevel: 10,
    depth: 8,
    movetimeMs: 2000,
    elo: 1500,
    description: 'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
  },
  hard: {
    id: 'hard',
    name: 'Difficile',
    skillLevel: 15,
    depth: 14,
    movetimeMs: 3000,
    elo: 1800,
    description: 'Niveau maître régional : vision tactique aiguisée et calcul en profondeur.',
  },
  expert: {
    id: 'expert',
    name: 'Expert',
    skillLevel: 20,
    depth: 20,
    movetimeMs: 4000,
    elo: 2400,
    description: 'Puissance maximale du réseau neuronal Fairy-Stockfish NNUE.',
  },
};

/**
 * Délai d'attente configurable (en millisecondes) avant d'afficher la popin de fin de partie (victoire/défaite/nulle).
 * Fixé à 3 secondes (3000 ms) par défaut.
 * Permet au joueur d'observer le dernier coup, les animations de déplacement et la position finale
 * de l'échiquier (mat, pat, abandon) avant que la fenêtre modale ne masque la vue.
 */
export const GAME_OVER_MODAL_DELAY_MS = 3000;

export const DEFAULT_AI_CUSTOM_SETTINGS: AiCustomSettings = {
  skillLevel: 12,
  depth: 10,
  movetimeSeconds: 2,
  threads: 2,
  hashSizeMb: 64,
  model: 'stockfish-nnue-full',
};

export function getDifficultyConfig(
  difficulty: AiDifficultyLevel,
  customSettings?: AiCustomSettings
): AiDifficultyConfig {
  if (difficulty !== 'custom') {
    return AI_DIFFICULTY_PRESETS[difficulty];
  }

  const s = customSettings || DEFAULT_AI_CUSTOM_SETTINGS;
  // Estimate Elo based on skillLevel and depth
  const estimatedElo = Math.min(2800, Math.max(1000, 1000 + s.skillLevel * 70 + s.depth * 25));

  return {
    id: 'custom',
    name: 'Personnalisé',
    skillLevel: s.skillLevel,
    depth: s.depth,
    movetimeMs: Math.round(s.movetimeSeconds * 1000),
    elo: estimatedElo,
    description: `Paramètres sur mesure (Niveau ${s.skillLevel}, Profondeur ${s.depth}, ${s.movetimeSeconds}s)`,
  };
}
