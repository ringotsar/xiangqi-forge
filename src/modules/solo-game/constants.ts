/**
 * Defines built-in bot personas, difficulty presets, and custom defaults.
 *
 * @remarks
 * The values configure engine search and draw behavior but do not perform
 * evaluation or mutate an active game.
 *
 * @packageDocumentation
 */
import type {
  BotDifficultyConfig,
  BotDifficulty,
  BotCustomSettings,
  BotPresetDifficulty,
  BotPersona,
} from './types';
import { formatLocalizedDecimal } from '../i18n/formatters';
import type { SupportedLanguage } from '../i18n/types';

/**
 * Seuil par défaut en centipions (cp) pour l'acceptation de la nulle par le moteur.
 * Si le score du bot est inférieur ou égal à ce seuil (botScore <= seuil), il accepte la nulle.
 * S'il est mené / perdant (botScore <= 0), il l'accepte systématiquement.
 * S'il mène au-delà de ce seuil (botScore > seuil), il refuse la nulle.
 */
export const DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP = 120;

/** Persona descriptions and draw policies for each bot difficulty. */
export const BOT_PERSONAS: Record<BotDifficulty, BotPersona> = {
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
    description:
      'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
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

/** The difficulties of the built-in bots, weakest first, in the order they are offered. */
export const BOT_PRESET_DIFFICULTIES: readonly BotPresetDifficulty[] = [
  'easy',
  'medium',
  'hard',
  'expert',
];

/** Returns a difficulty persona with any custom draw policy applied. */
export function getBotPersona(
  difficulty: BotDifficulty,
  customSettings?: BotCustomSettings,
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

/**
 * Search settings and display data of the four built-in bots.
 *
 * @remarks
 * Each bot is given a node limit, a depth limit, a time limit, a number of lines
 * (`multiPv`) and a choice level (`skillLevel`); `BotDifficultyConfig` says what
 * each one does. The node limit is the one meant to be reached: it is what makes
 * a bot as strong on a phone as on a desktop. The time limit is a ceiling for
 * slow devices, and the depth limit a ceiling for positions with few pieces,
 * where the same number of nodes sees much further.
 *
 * These values are a first setting, not the result of a calibration. Only the
 * order of the bots was checked, on the development machine with the HCE build
 * and one thread: Maître Zhang won 12 games out of 12 against Novice Li,
 * Commandant Chen 10 out of 10 against Maître Zhang, and Fairy-Stockfish 14 won
 * 2 games out of 3 against Commandant Chen, the third being unfinished after
 * 200 plies. The gaps between the first three bots are therefore wide, and the
 * `elo` figures are only labels. To retune a bot:
 * - raise `nodes` to make it see further and answer later (about 100 000 to
 *   200 000 nodes per second and per thread on a desktop);
 * - raise `multiPv`, or lower `skillLevel`, to make it choose a move other than
 *   the best more often; with `multiPv` at 1 it always plays the best move
 *   found.
 *
 * `minMoveDelayMs` is not a strength setting: it is the pace of the bot. The
 * node limits make Novice Li and Maître Zhang find their move in a few
 * hundredths or tenths of a second; without this delay a bot-vs-bot
 * game between them is over before it can be watched. Raise it for a bot that
 * should seem to ponder, set it to 0 for a bot that answers as soon as it can.
 */
export const BOT_DIFFICULTY_PRESETS: Record<BotPresetDifficulty, BotDifficultyConfig> = {
  easy: {
    id: 'easy',
    name: 'Facile',
    nodes: 2_000,
    depth: 4,
    movetimeMs: 1200,
    minMoveDelayMs: 600,
    multiPv: 4,
    skillLevel: 3,
    elo: 1200,
    description: 'Fait des erreurs occasionnelles, idéal pour s’initier aux pièges du Xiangqi.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.easy.drawAcceptanceThresholdCp,
  },
  medium: {
    id: 'medium',
    name: 'Moyen',
    nodes: 20_000,
    depth: 8,
    movetimeMs: 2000,
    minMoveDelayMs: 800,
    multiPv: 4,
    skillLevel: 10,
    elo: 1500,
    description:
      'Niveau club solide : pas d’erreurs tactiques grossières, jeu positionnel équilibré.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.medium.drawAcceptanceThresholdCp,
  },
  hard: {
    id: 'hard',
    name: 'Difficile',
    nodes: 150_000,
    depth: 14,
    movetimeMs: 3000,
    minMoveDelayMs: 1000,
    multiPv: 2,
    skillLevel: 15,
    elo: 1800,
    description: 'Niveau maître régional : vision tactique aiguisée et calcul en profondeur.',
    drawAcceptanceThresholdCp: BOT_PERSONAS.hard.drawAcceptanceThresholdCp,
  },
  expert: {
    id: 'expert',
    name: 'Expert',
    nodes: 0,
    depth: 20,
    movetimeMs: 4000,
    minMoveDelayMs: 1000,
    multiPv: 1,
    skillLevel: 20,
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

/**
 * Node limits the custom difficulty offers, weakest first; the last one, 0, means no
 * node limit. The steps roughly double, because doubling the nodes adds about
 * one ply of depth.
 */
export const BOT_NODE_LIMIT_STEPS: readonly number[] = [
  1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 0,
];

/**
 * Default search settings of the custom bot difficulty: between Maître Zhang and
 * Commandant Chen.
 */
export const DEFAULT_BOT_CUSTOM_SETTINGS: BotCustomSettings = {
  nodes: 50_000,
  depth: 10,
  movetimeSeconds: 2,
  minMoveDelaySeconds: 0.8,
  multiPv: 4,
  skillLevel: 12,
  threads: 2,
  hashSizeMb: 64,
  model: 'stockfish-nnue-full',
  drawAcceptanceThresholdCp: DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
};

/** Resolves the selected difficulty to search parameters and localized display data. */
export function getDifficultyConfig(
  difficulty: BotDifficulty,
  customSettings?: BotCustomSettings,
  language: SupportedLanguage = 'fr',
): BotDifficultyConfig {
  if (difficulty !== 'custom') {
    return BOT_DIFFICULTY_PRESETS[difficulty];
  }

  const s = customSettings || DEFAULT_BOT_CUSTOM_SETTINGS;
  // Estimate Elo based on skillLevel and depth
  const estimatedElo = Math.min(2800, Math.max(1000, 1000 + s.skillLevel * 70 + s.depth * 25));
  const formattedMovetime = formatLocalizedDecimal(s.movetimeSeconds, language, {
    minDecimals: 0,
    maxDecimals: 1,
  });

  const config: BotDifficultyConfig = {
    id: 'custom',
    name: 'Personnalisé',
    nodes: s.nodes,
    depth: s.depth,
    movetimeMs: Math.round(s.movetimeSeconds * 1000),
    minMoveDelayMs: Math.round(s.minMoveDelaySeconds * 1000),
    multiPv: s.multiPv,
    skillLevel: s.skillLevel,
    elo: estimatedElo,
    description: `Paramètres sur mesure (Niveau ${s.skillLevel}, Profondeur ${s.depth}, ${formattedMovetime}s)`,
  };

  if (s.drawAcceptanceThresholdCp !== undefined) {
    config.drawAcceptanceThresholdCp = s.drawAcceptanceThresholdCp;
  }

  return config;
}
