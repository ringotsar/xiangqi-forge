import { z } from 'zod';

/**
 * Moteurs et réseaux neuronaux supportés
 */
export const EngineModelIdSchema = z.enum([
  'stockfish-nnue-full',
  'stockfish-nnue-light',
  'stockfish-classic-hce',
  'komodo-xiangqi',
]);
export type EngineModelId = z.infer<typeof EngineModelIdSchema>;

/**
 * Mode d'exécution du calcul
 */
export const EngineComputeModeSchema = z.enum(['local', 'remote']);
export type EngineComputeMode = z.infer<typeof EngineComputeModeSchema>;

/**
 * Schéma Zod complet de validation des paramètres du moteur
 */
export const EngineSettingsSchema = z.object({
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

  // 6. Choix du moteur / réseau neuronal
  model: EngineModelIdSchema,

  // 7. Calcul local vs distant
  computeMode: EngineComputeModeSchema,

  // URL optionnelle du serveur distant (si computeMode === 'remote')
  remoteEndpointUrl: z.string().url().or(z.literal('')).optional(),
});

export type EngineSettings = z.infer<typeof EngineSettingsSchema>;

/**
 * Valeurs par défaut recommandées
 */
export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  multiPv: 1,
  depth: 18,
  searchTimeSeconds: 4,
  threads: 2,
  hashSizeMb: 64,
  model: 'stockfish-nnue-full',
  computeMode: 'local',
  remoteEndpointUrl: 'https://api.xiangqi-forge.app/engine/v1',
};

/**
 * Métadonnées descriptives pour chaque modèle de moteur
 */
export interface EngineModelMeta {
  id: EngineModelId;
  name: string;
  badge: string;
  size: string;
  description: string;
}

export const ENGINE_MODELS_INFO: Record<EngineModelId, EngineModelMeta> = {
  'stockfish-nnue-full': {
    id: 'stockfish-nnue-full',
    name: 'Stockfish NNUE complet',
    badge: 'Recommandé',
    size: '40 Mo',
    description: "Réseau neuronal complet de 40 Mo pour une précision tactique et stratégique maximale.",
  },
  'stockfish-nnue-light': {
    id: 'stockfish-nnue-light',
    name: 'Stockfish NNUE allégé',
    badge: 'Rapide',
    size: '7 Mo',
    description: "Version allégée de 7 Mo avec chargement ultra-rapide et faible empreinte mémoire.",
  },
  'stockfish-classic-hce': {
    id: 'stockfish-classic-hce',
    name: 'Stockfish Classic HCE',
    badge: 'Classique',
    size: '1.6 Mo',
    description: "Moteur algorithmique traditionnel sans réseau neuronal (Handcrafted Evaluation pure).",
  },
  'komodo-xiangqi': {
    id: 'komodo-xiangqi',
    name: 'Komodo Xiangqi',
    badge: 'Positionnel',
    size: '15 Mo',
    description: "Moteur axé sur la structure de pions, le jeu positionnel et la coordination à long terme.",
  },
};

/**
 * Tailles recommandées pour la table de hachage
 */
export const HASH_SIZE_PRESETS = [16, 32, 64, 128, 256, 512, 1024, 2048] as const;

/**
 * Clé de stockage local
 */
export const ENGINE_SETTINGS_STORAGE_KEY = 'xiangqi-forge_stockfish_settings_v1';

// In-memory fallback for non-browser or test environments
let memoryStore: Record<string, string> = {};

export function getStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear?: () => void;
} {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.getItem('__test__');
      return localStorage;
    }
  } catch {
    // Node.js 22+ experimental localStorage without --localstorage-file throws
  }

  return {
    getItem: (key: string) => memoryStore[key] ?? null,
    setItem: (key: string, value: string) => {
      memoryStore[key] = value;
    },
    removeItem: (key: string) => {
      delete memoryStore[key];
    },
    clear: () => {
      memoryStore = {};
    },
  };
}

/**
 * Charger les paramètres depuis le stockage avec validation Zod
 */
export function loadEngineSettings(): EngineSettings {
  try {
    const storage = getStorage();
    const raw = storage.getItem(ENGINE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ENGINE_SETTINGS };

    const parsedJson: unknown = JSON.parse(raw);
    const result = EngineSettingsSchema.safeParse(parsedJson);

    if (result.success) {
      return result.data;
    }

    console.warn('[Xiangqi Forge Engine] Invalid settings in localStorage, resetting to defaults:', result.error);
    return { ...DEFAULT_ENGINE_SETTINGS };
  } catch (err) {
    console.warn('[Xiangqi Forge Engine] Error reading settings from localStorage:', err);
    return { ...DEFAULT_ENGINE_SETTINGS };
  }
}

/**
 * Enregistrer les paramètres dans le stockage avec validation Zod
 */
export function saveEngineSettings(settings: EngineSettings): boolean {
  const parseResult = EngineSettingsSchema.safeParse(settings);
  if (!parseResult.success) {
    console.error('[Xiangqi Forge Engine] Attempted to save invalid settings:', parseResult.error);
    return false;
  }

  try {
    const storage = getStorage();
    storage.setItem(ENGINE_SETTINGS_STORAGE_KEY, JSON.stringify(parseResult.data));
    return true;
  } catch (err) {
    console.error('[Xiangqi Forge Engine] Failed to write settings to localStorage:', err);
    return false;
  }
}

/**
 * Réinitialiser les paramètres aux valeurs par défaut
 */
export function resetEngineSettings(): EngineSettings {
  try {
    const storage = getStorage();
    storage.removeItem(ENGINE_SETTINGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_ENGINE_SETTINGS };
}
