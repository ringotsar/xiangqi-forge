/**
 * Defines pure engine configuration schemas, defaults, normalization, and device resource limits.
 *
 * @remarks
 * Free of `window`, `localStorage`, and Web Worker APIs so web and native shells share
 * identical Zod validation and hardware clamping; storage adapters live outside `@xiangqi-forge/core`.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import { SAFE_URL_STRING_REGEX } from './safe-url';

/**
 * 4 Modes d'évaluation du moteur Xiangqi Forge :
 * 1. fairy-stockfish-hce   : Fairy-Stockfish HCE (Local WASM - 1.6 Mo, léger, autonome et sans réseau)
 * 2. fairy-stockfish-nnue  : Fairy-Stockfish NNUE (Local WASM - ~12 Mo, grand maître positionnel)
 * 3. chessdb     : ChessDB Cloud (API publique gratuite chessdb.cn - base mondiale)
 * 4. custom-api  : API Personnalisée (Cloud privé - endpoint REST configurable)
 */
export const EngineModeSchema = z.enum([
  'fairy-stockfish-hce',
  'fairy-stockfish-nnue',
  'chessdb',
  'custom-api',
]);
/** Supported local and remote analysis providers. */
export type EngineMode = z.infer<typeof EngineModeSchema>;

/**
 * Anciens identifiants de modèles (conservés pour rétrocompatibilité)
 */
export const EngineModelIdSchema = z.enum([
  'stockfish-nnue-full',
  'stockfish-nnue-light',
  'stockfish-classic-hce',
  'komodo-xiangqi',
]);
/** Legacy model identifiers retained for stored-settings compatibility. */
export type EngineModelId = z.infer<typeof EngineModelIdSchema>;

/**
 * Mode d'exécution du calcul (rétrocompatibilité)
 */
export const EngineComputeModeSchema = z.enum(['local', 'remote']);
/** Legacy local/remote execution mode retained for compatibility. */
export type EngineComputeMode = z.infer<typeof EngineComputeModeSchema>;

/** Validates optional HTTP(S) endpoints and rejects credentials and metadata hosts. */
export const SafeEndpointUrlSchema = z.string().refine(
  (val) => {
    if (val === '') return true;
    if (!SAFE_URL_STRING_REGEX.test(val)) return false;
    try {
      const parsed = new URL(val);
      return (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.hostname.length > 0 &&
        !parsed.username &&
        !parsed.password &&
        !val.includes('..') &&
        !parsed.hostname.startsWith('169.254.')
      );
    } catch {
      return false;
    }
  },
  {
    message: 'URL must be a valid HTTP or HTTPS address without credentials or metadata endpoints',
  },
);

/**
 * Schéma Zod complet de validation des paramètres du moteur
 */
export const EngineSettingsSchema = z.object({
  // Mode unifié du moteur (4 modes clairs)
  engineMode: z.preprocess((mode) => {
    if (mode === 'fairy-hce') return 'fairy-stockfish-hce';
    if (mode === 'fairy-nnue') return 'fairy-stockfish-nnue';
    return mode;
  }, EngineModeSchema.default('fairy-stockfish-hce')),

  // 1. Nombre de lignes d'analyse (MultiPV) : 1 à 5 lignes
  multiPv: z.number().int().min(1).max(5),

  // 2. Profondeur de calcul (Search Depth) : 0 = illimitée, ou de 6 à 64 demi-coups
  depth: z.number().int().min(0).max(64),

  // 3. Temps de réflexion par coup (Search Time en secondes) : 0 = infini, ou 1 à 120 secondes
  searchTimeSeconds: z.number().int().min(0).max(120),

  // 4. Nombre de cœurs / processeurs (Threads) : 1 à 16 cœurs
  threads: z.number().int().min(1).max(16),

  // 5. Mémoire allouée / table de hachage (Hash Size en Mo) : 16 Mo à 2048 Mo
  hashSizeMb: z.number().int().min(16).max(2048),

  // 6. Choix du modèle (rétrocompatibilité)
  model: EngineModelIdSchema.optional(),

  // 7. Calcul local vs distant (rétrocompatibilité)
  computeMode: EngineComputeModeSchema.optional(),

  // URL du serveur distant pour le mode 'custom-api' (validation protocole sécurisé HTTP/HTTPS)
  remoteEndpointUrl: SafeEndpointUrlSchema.optional(),

  // URL de l'API ChessDB pour le mode 'chessdb' (validation protocole sécurisé HTTP/HTTPS)
  chessDbEndpointUrl: SafeEndpointUrlSchema.optional(),
});

/** Validated engine configuration inferred from {@link EngineSettingsSchema}. */
export type EngineSettings = z.infer<typeof EngineSettingsSchema>;

/**
 * Métadonnées descriptives pour chacun des 4 modes d'analyse
 */
export interface EngineModeMeta {
  id: EngineMode;
  name: string;
  shortName: string;
  badge: string;
  tag: string;
  type: 'local' | 'cloud';
  description: string;
}

/** User-facing descriptions for each supported engine mode. */
export const ENGINE_MODES_INFO: Record<EngineMode, EngineModeMeta> = {
  'fairy-stockfish-hce': {
    id: 'fairy-stockfish-hce',
    name: 'Fairy-Stockfish HCE',
    shortName: 'Fairy HCE',
    badge: 'Local (1,6 Mo)',
    tag: 'Léger & Autonome',
    type: 'local',
    description:
      'Évaluation algorithmique traditionnelle (Handcrafted Evaluation) intégrée dans le navigateur. Rapide, sans réseau et économe en batterie.',
  },
  'fairy-stockfish-nnue': {
    id: 'fairy-stockfish-nnue',
    name: 'Fairy-Stockfish NNUE',
    shortName: 'Fairy NNUE',
    badge: 'Local (~12 Mo)',
    tag: 'Grand Maître',
    type: 'local',
    description:
      'Réseau neuronal profond spécifique au Xiangqi. Précision tactique et positionnelle maximale, 100% autonome et confidentiel.',
  },
  chessdb: {
    id: 'chessdb',
    name: 'ChessDB Cloud',
    shortName: 'ChessDB',
    badge: 'Cloud Public',
    tag: 'Base Mondiale',
    type: 'cloud',
    description:
      'Bibliothèque cloud mondiale spécialisée Xiangqi (chessdb.cn). Évaluations et coups instantanés issus de supercalculateurs et tables de finales.',
  },
  'custom-api': {
    id: 'custom-api',
    name: 'API Personnalisée',
    shortName: 'API Custom',
    badge: 'Cloud Privé',
    tag: 'Serveur Dédié',
    type: 'cloud',
    description:
      'Déléguez l’analyse à votre propre serveur ou cluster de calcul via un point de terminaison REST configurable (POST /evaluate).',
  },
};

/**
 * Descriptive metadata for legacy engine model identifiers.
 */
export interface EngineModelMeta {
  id: EngineModelId;
  name: string;
  badge: string;
  size: string;
  description: string;
}

/** Display metadata for legacy models retained in saved settings. */
export const ENGINE_MODELS_INFO: Record<EngineModelId, EngineModelMeta> = {
  'stockfish-nnue-full': {
    id: 'stockfish-nnue-full',
    name: 'Stockfish NNUE complet',
    badge: 'Recommandé',
    size: '40 Mo',
    description:
      'Réseau neuronal complet de 40 Mo pour une précision tactique et stratégique maximale.',
  },
  'stockfish-nnue-light': {
    id: 'stockfish-nnue-light',
    name: 'Stockfish NNUE allégé',
    badge: 'Rapide',
    size: '7 Mo',
    description:
      'Version allégée de 7 Mo avec chargement ultra-rapide et faible empreinte mémoire.',
  },
  'stockfish-classic-hce': {
    id: 'stockfish-classic-hce',
    name: 'Stockfish Classic HCE',
    badge: 'Classique',
    size: '1.6 Mo',
    description:
      'Moteur algorithmique traditionnel sans réseau neuronal (Handcrafted Evaluation pure).',
  },
  'komodo-xiangqi': {
    id: 'komodo-xiangqi',
    name: 'Komodo Xiangqi',
    badge: 'Positionnel',
    size: '15 Mo',
    description:
      'Moteur axé sur la structure de pions, le jeu positionnel et la coordination à long terme.',
  },
};

/** Hardware limits applied on phones and tablets. */
export interface EngineResourceLimits {
  /** True when the current device is a phone or tablet. */
  readonly isMobile: boolean;
  /** Upper bound for `Threads`; absent on desktop. */
  readonly maxThreads?: number;
  /** Upper bound for the transposition table in MiB; absent on desktop. */
  readonly maxHashSizeMb?: number;
}

/** Optional host capability snapshot inspected when computing mobile resource bounds. */
export interface EngineHostInfo {
  readonly userAgent?: string | undefined;
  readonly mobileHint?: boolean | undefined;
  readonly maxTouchPoints?: number | undefined;
  readonly hardwareConcurrency?: number | undefined;
}

interface NavigatorLike {
  readonly userAgent?: string;
  readonly maxTouchPoints?: number;
  readonly hardwareConcurrency?: number;
  readonly userAgentData?: { readonly mobile?: boolean };
}

function readAmbientHostInfo(): EngineHostInfo | undefined {
  const nav = (globalThis as { readonly navigator?: NavigatorLike }).navigator;
  if (!nav) return undefined;
  return {
    userAgent: nav.userAgent,
    mobileHint: nav.userAgentData?.mobile,
    maxTouchPoints: nav.maxTouchPoints,
    hardwareConcurrency: nav.hardwareConcurrency,
  };
}

/**
 * Detects conservative engine limits for the supplied or ambient host device.
 *
 * @param host Optional host descriptor; defaults to ambient `globalThis.navigator` when available.
 * @returns Per-instance thread and transposition-table ceilings.
 *
 * @remarks
 * Mobile browsers expose few cores to a WebAssembly worker and kill tabs that
 * reserve too much memory. Keeping one core for the interface and limiting each
 * hash table to 256 MiB reduces memory pressure; it does not bound total WASM or
 * NNUE memory. iPadOS can use a Macintosh user agent, so multi-touch capability
 * is also checked for that identity. Ordinary desktop settings stay unchanged.
 */
export function detectEngineResourceLimits(
  host: EngineHostInfo | undefined = readAmbientHostInfo(),
): EngineResourceLimits {
  if (!host) return { isMobile: false };

  const userAgent = host.userAgent ?? '';
  const maxTouchPoints = host.maxTouchPoints ?? 0;
  const desktopIdentifiedIPad = /Macintosh/i.test(userAgent) && maxTouchPoints > 1;
  const isMobile =
    host.mobileHint === true ||
    /Android|iPhone|iPad|iPod/i.test(userAgent) ||
    desktopIdentifiedIPad;
  if (!isMobile) return { isMobile: false };

  const cores = host.hardwareConcurrency || 4;
  return {
    isMobile: true,
    maxThreads: Math.max(1, Math.min(4, cores - 1)),
    maxHashSizeMb: 256,
  };
}

/** Clamps requested engine resources to the limits of the device. */
export function resolveEffectiveEngineResources(
  threads: number,
  hashSizeMb: number,
  limits: EngineResourceLimits = detectEngineResourceLimits(),
): { threads: number; hashSizeMb: number } {
  return {
    threads: limits.maxThreads ? Math.min(threads, limits.maxThreads) : threads,
    hashSizeMb: limits.maxHashSizeMb ? Math.min(hashSizeMb, limits.maxHashSizeMb) : hashSizeMb,
  };
}

/**
 * Valeurs par défaut recommandées
 */
export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  engineMode: 'fairy-stockfish-hce',
  multiPv: 1,
  depth: 18,
  searchTimeSeconds: 4,
  threads: 2,
  hashSizeMb: 64,
  model: 'stockfish-classic-hce',
  computeMode: 'local',
  remoteEndpointUrl: 'https://api.xiangqi-forge.app/engine/v1',
  chessDbEndpointUrl: 'https://www.chessdb.cn/chessdb.php',
};

/**
 * Tailles recommandées pour la table de hachage
 */
export const HASH_SIZE_PRESETS = [16, 32, 64, 128, 256, 512, 1024, 2048] as const;

/**
 * Persistence key shared across storage adapters for serialized engine settings.
 */
export const ENGINE_SETTINGS_STORAGE_KEY = 'xiangqi-forge_stockfish_settings_v1';

/**
 * Harmonise les paramètres pour assurer la cohérence entre engineMode, model et computeMode
 */
export function normalizeEngineSettings(settings: Partial<EngineSettings>): EngineSettings {
  const merged: EngineSettings = { ...DEFAULT_ENGINE_SETTINGS, ...settings };

  // 1. Si engineMode a été explicitement fourni dans settings
  if (settings.engineMode) {
    switch (settings.engineMode) {
      case 'fairy-stockfish-hce':
        merged.computeMode = 'local';
        merged.model = 'stockfish-classic-hce';
        break;
      case 'fairy-stockfish-nnue':
        merged.computeMode = 'local';
        merged.model = 'stockfish-nnue-full';
        break;
      case 'chessdb':
        merged.computeMode = 'remote';
        merged.model = settings.model ?? 'stockfish-nnue-full';
        break;
      case 'custom-api':
        merged.computeMode = 'remote';
        merged.model = settings.model ?? 'stockfish-nnue-full';
        break;
    }
  } else if (settings.model) {
    // Si model a été fourni sans engineMode (rétrocompatibilité)
    if (settings.model === 'stockfish-classic-hce') {
      merged.engineMode = 'fairy-stockfish-hce';
      merged.computeMode = 'local';
    } else {
      merged.engineMode = 'fairy-stockfish-nnue';
      merged.computeMode = 'local';
    }
  } else if (settings.computeMode === 'remote') {
    merged.engineMode = 'custom-api';
  } else if (merged.engineMode === 'fairy-stockfish-nnue') {
    merged.computeMode = 'local';
    merged.model = 'stockfish-nnue-full';
  } else {
    merged.computeMode = 'local';
    merged.model = 'stockfish-classic-hce';
  }

  return merged;
}
