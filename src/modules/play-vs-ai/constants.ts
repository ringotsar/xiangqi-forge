/**
 * Defines built-in AI personas, difficulty presets, and custom defaults.
 *
 * @remarks
 * The values configure engine search and draw behavior but do not perform
 * evaluation or mutate an active game.
 *
 * @packageDocumentation
 */
import type { AiDifficultyConfig, AiDifficultyLevel, AiCustomSettings, BotPersona } from './types';
import { formatLocalizedDecimal } from '../i18n/formatters';
import type { SupportedLanguage } from '../i18n/types';

/**
 * Seuil par défaut en centipions (cp) pour l'acceptation de la nulle par le moteur.
 * Si le score du bot est inférieur ou égal à ce seuil (botScore <= seuil), il accepte la nulle.
 * S'il est mené / perdant (botScore <= 0), il l'accepte systématiquement.
 * S'il mène au-delà de ce seuil (botScore > seuil), il refuse la nulle.
 */
export const DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP = 120;

/** Persona descriptions and draw policies for each AI difficulty. */
export const BOT_PERSONAS: Record<AiDifficultyLevel, BotPersona> = {
  easy: {
    id: 'easy',
    name: 'Novice Li',
    title: 'Débutant',
    avatar: '🌱',
    color: 'border-emerald-400 dark:border-emerald-600',
    description: 'Fait des erreurs occasionnelles, idéal pour s’initier aux pièges du Xiangqi.',
    drawAcceptanceThresholdCp: 60,
  },
  medium: {
    id: 'medium',
    name: 'Maître Zhang',
    title: 'Joueur de Club',
    avatar: '🏮',
    color: 'border-blue-400 dark:border-blue-600',
    description: 'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
    drawAcceptanceThresholdCp: 120,
  },
  hard: {
    id: 'hard',
    name: 'Commandant Chen',
    title: 'Maître Régional',
    avatar: '⚔️',
    color: 'border-purple-400 dark:border-purple-600',
    description: 'Niveau maître régional : vision tactique aiguisée et calcul en profondeur.',
    drawAcceptanceThresholdCp: 150,
  },
  expert: {
    id: 'expert',
    name: 'Fairy-Stockfish 14',
    title: 'Grand Maître NNUE',
    avatar: '🤖',
    color: 'border-rose-400 dark:border-rose-600',
    description: 'Puissance maximale du réseau neuronal Fairy-Stockfish NNUE.',
    drawAcceptanceThresholdCp: 100,
  },
  custom: {
    id: 'custom',
    name: 'Sur-Mesure',
    title: 'Personnalisé',
    avatar: '⚙️',
    color: 'border-amber-400 dark:border-amber-600',
    description: 'Configuration sur-mesure personnalisée.',
    drawAcceptanceThresholdCp: DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  },
};

/** Returns a difficulty persona with any custom draw policy applied. */
export function getBotPersona(
  difficulty: AiDifficultyLevel,
  customSettings?: AiCustomSettings
): BotPersona {
  const base = BOT_PERSONAS[difficulty];
  if (difficulty === 'custom' && customSettings?.drawAcceptanceThresholdCp !== undefined) {
    return {
      ...base,
      drawAcceptanceThresholdCp: customSettings.drawAcceptanceThresholdCp,
    };
  }
  return base;
}

/** Search configuration and display metadata for built-in AI difficulty levels. */
export const AI_DIFFICULTY_PRESETS: Record<Exclude<AiDifficultyLevel, 'custom'>, AiDifficultyConfig> = {
  easy: {
    id: 'easy',
    name: 'Facile',
    skillLevel: 3,
    depth: 4,
    movetimeMs: 1200,
    elo: 1200,
    description: 'Fait des erreurs occasionnelles, idéal pour s’initier aux pièges du Xiangqi.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.easy.drawAcceptanceThresholdCp,
  },
  medium: {
    id: 'medium',
    name: 'Moyen',
    skillLevel: 10,
    depth: 8,
    movetimeMs: 2000,
    elo: 1500,
    description: 'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.medium.drawAcceptanceThresholdCp,
  },
  hard: {
    id: 'hard',
    name: 'Difficile',
    skillLevel: 15,
    depth: 14,
    movetimeMs: 3000,
    elo: 1800,
    description: 'Niveau maître régional : vision tactique aiguisée et calcul en profondeur.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.hard.drawAcceptanceThresholdCp,
  },
  expert: {
    id: 'expert',
    name: 'Expert',
    skillLevel: 20,
    depth: 20,
    movetimeMs: 4000,
    elo: 2400,
    description: 'Puissance maximale du réseau neuronal Fairy-Stockfish NNUE.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.expert.drawAcceptanceThresholdCp,
  },
};

/**
 * Délai d'attente configurable (en millisecondes) avant d'afficher la popin de fin de partie (victoire/défaite/nulle).
 * Fixé à 3 secondes (3000 ms) par défaut.
 * Permet au joueur d'observer le dernier coup, les animations de déplacement et la position finale
 * de l'échiquier (mat, pat, abandon) avant que la fenêtre modale ne masque la vue.
 */
export const GAME_OVER_MODAL_DELAY_MS = 3000;

/** Default search parameters used by the custom AI difficulty. */
export const DEFAULT_AI_CUSTOM_SETTINGS: AiCustomSettings = {
  skillLevel: 12,
  depth: 10,
  movetimeSeconds: 2,
  threads: 2,
  hashSizeMb: 64,
  model: 'stockfish-nnue-full',
  drawAcceptanceThresholdCp: DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
};

/** Resolves the selected difficulty to search parameters and localized display data. */
export function getDifficultyConfig(
  difficulty: AiDifficultyLevel,
  customSettings?: AiCustomSettings,
  language: SupportedLanguage = 'fr'
): AiDifficultyConfig {
  if (difficulty !== 'custom') {
    return AI_DIFFICULTY_PRESETS[difficulty];
  }

  const s = customSettings || DEFAULT_AI_CUSTOM_SETTINGS;
  // Estimate Elo based on skillLevel and depth
  const estimatedElo = Math.min(2800, Math.max(1000, 1000 + s.skillLevel * 70 + s.depth * 25));
  const formattedMovetime = formatLocalizedDecimal(s.movetimeSeconds, language, {
    minDecimals: 0,
    maxDecimals: 1,
  });

  const config: AiDifficultyConfig = {
    id: 'custom',
    name: 'Personnalisé',
    skillLevel: s.skillLevel,
    depth: s.depth,
    movetimeMs: Math.round(s.movetimeSeconds * 1000),
    elo: estimatedElo,
    description: `Paramètres sur mesure (Niveau ${s.skillLevel}, Profondeur ${s.depth}, ${formattedMovetime}s)`,
  };

  if (s.drawAcceptanceThresholdCp !== undefined) {
    config.drawAcceptanceThresholdCp = s.drawAcceptanceThresholdCp;
  }

  return config;
}
