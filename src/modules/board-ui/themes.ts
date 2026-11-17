/**
 * Defines board and piece theme catalogs, presets, and saved selections.
 *
 * @remarks
 * Presentation choices are persisted here independently of Xiangqi position
 * state; theme IDs must resolve to a valid catalog entry or documented fallback.
 *
 * @packageDocumentation
 */
import { PieceStyleMode } from './types';

/** Categories available when browsing board and piece themes. */
export type ThemeCategory = 'chinese' | 'western' | 'fantasy' | 'personalized';

/** Color and decoration settings for one board theme. */
export interface BoardTheme {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description?: string;
  boardBg: string;
  bgGradient: [string, string, string, string];
  boardBorder: string;
  borderTrim?: string;
  gridLine: string;
  riverText: string;
  riverLabel?: { left: string; right: string };
  palaceLine: string;
  coordColor: string;
  markerColor?: string;
  lastMoveHighlight: string;
  checkAura: string;
  isChildDrawing?: boolean;
}

/** Piece rendering styles and colors for one piece theme. */
export interface PieceTheme {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description?: string;
  styleMode: PieceStyleMode;
  iconSet?: 'chess' | 'child-drawing';
  fontFamily?: string;
  // Red piece styling
  redDiscGradient: [string, string, string, string];
  redRimColor: string;
  redTextColor: string;
  redTextShadow: string;
  // Black piece styling
  blackDiscGradient: [string, string, string, string];
  blackRimColor: string;
  blackTextColor: string;
  blackTextShadow: string;
  highlightColor?: string;
}

/** Pairing of a board and piece theme shown as one selectable preset. */
export interface ThemePreset {
  id: string;
  name: string;
  category: 'chinese' | 'western' | 'fantasy';
  description: string;
  boardThemeId: string;
  pieceThemeId: string;
  badge?: string;
}

/** Persisted selection of the active board theme and piece theme. */
export interface BoardPieceThemeState {
  category: ThemeCategory;
  presetId: string | null;
  boardThemeId: string;
  pieceThemeId: string;
}

/* ==========================================================================
   BOARD THEMES DEFINITIONS
   ========================================================================== */

export const BOARD_THEMES: Record<string, BoardTheme> = {
  // Chinese Boards
  'classic-wood': {
    id: 'classic-wood',
    name: 'Bois Classique',
    category: 'chinese',
    description: 'Texture bois chaleureuse traditionnelle avec gravures sombres.',
    boardBg: '#e9be78',
    bgGradient: ['#f2d39b', '#e8c287', '#deba7d', '#caa466'],
    boardBorder: '#6d3914',
    borderTrim: '#6d3914',
    gridLine: '#542c0f',
    riverText: '#542c0f',
    riverLabel: { left: '楚 河', right: '漢 界' },
    palaceLine: '#542c0f',
    coordColor: '#6d3914',
    markerColor: '#542c0f',
    lastMoveHighlight: 'rgba(59, 130, 246, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  bamboo: {
    id: 'bamboo',
    name: 'Bambou Naturel',
    category: 'chinese',
    description: 'Teinte bambou doré aux reflets végétaux printaniers.',
    boardBg: '#ded29f',
    bgGradient: ['#f3ecd3', '#e8deb3', '#ded29f', '#c9ba7e'],
    boardBorder: '#524921',
    borderTrim: '#524921',
    gridLine: '#423a1a',
    riverText: '#423a1a',
    riverLabel: { left: '楚 河', right: '漢 界' },
    palaceLine: '#423a1a',
    coordColor: '#524921',
    markerColor: '#423a1a',
    lastMoveHighlight: 'rgba(16, 185, 129, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  'ink-parchment': {
    id: 'ink-parchment',
    name: 'Parchemin & Encre',
    category: 'chinese',
    description: 'Papier de riz sépia antique et tracés calligraphiques purs.',
    boardBg: '#ebe0c4',
    bgGradient: ['#faf7f0', '#f3edd9', '#ebe0c4', '#dcd0af'],
    boardBorder: '#292524',
    borderTrim: '#44403c',
    gridLine: '#1c1917',
    riverText: '#1c1917',
    riverLabel: { left: '楚 河', right: '漢 界' },
    palaceLine: '#1c1917',
    coordColor: '#44403c',
    markerColor: '#1c1917',
    lastMoveHighlight: 'rgba(99, 102, 241, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  'imperial-jade': {
    id: 'imperial-jade',
    name: 'Jade Céladon',
    category: 'chinese',
    description: 'Nuances de pierre de jade noble et lignes vert profond.',
    boardBg: '#a9d1b7',
    bgGradient: ['#d8ece0', '#c2dfcd', '#a9d1b7', '#7fae8d'],
    boardBorder: '#1e3f2b',
    borderTrim: '#1e3f2b',
    gridLine: '#163322',
    riverText: '#163322',
    riverLabel: { left: '楚 河', right: '漢 界' },
    palaceLine: '#163322',
    coordColor: '#1e3f2b',
    markerColor: '#163322',
    lastMoveHighlight: 'rgba(6, 182, 212, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  'red-lacquer': {
    id: 'red-lacquer',
    name: 'Laque Impériale & Or',
    category: 'chinese',
    description: 'Laque rouge cinnabre profond rehaussée de dorures impériales.',
    boardBg: '#70102b',
    bgGradient: ['#991b1b', '#831414', '#660d0d', '#480606'],
    boardBorder: '#d97706',
    borderTrim: '#f59e0b',
    gridLine: '#f59e0b',
    riverText: '#fbbf24',
    riverLabel: { left: '楚 河', right: '漢 界' },
    palaceLine: '#f59e0b',
    coordColor: '#fcd34d',
    markerColor: '#f59e0b',
    lastMoveHighlight: 'rgba(251, 191, 36, 0.55)',
    checkAura: 'rgba(239, 68, 68, 0.9)',
  },

  // Western Boards
  walnut: {
    id: 'walnut',
    name: 'Noyer Tournoi',
    category: 'western',
    description: 'Bois noble de noyer façon échiquier de club international.',
    boardBg: '#d0b689',
    bgGradient: ['#e8d7bb', '#dfcaa4', '#d0b689', '#ba9965'],
    boardBorder: '#422006',
    borderTrim: '#422006',
    gridLine: '#381c05',
    riverText: '#381c05',
    riverLabel: { left: 'RIVER', right: 'RIVIÈRE' },
    palaceLine: '#381c05',
    coordColor: '#582a08',
    markerColor: '#381c05',
    lastMoveHighlight: 'rgba(59, 130, 246, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  'marble-white': {
    id: 'marble-white',
    name: 'Marbre & Albâtre',
    category: 'western',
    description: 'Marbre blanc minéral épuré avec lignes contemporaines.',
    boardBg: '#f1f5f9',
    bgGradient: ['#ffffff', '#f8fafc', '#f1f5f9', '#e2e8f0'],
    boardBorder: '#334155',
    borderTrim: '#475569',
    gridLine: '#475569',
    riverText: '#334155',
    riverLabel: { left: 'XIANGQI', right: 'CHESS' },
    palaceLine: '#475569',
    coordColor: '#334155',
    markerColor: '#475569',
    lastMoveHighlight: 'rgba(14, 165, 233, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },
  'slate-dark': {
    id: 'slate-dark',
    name: 'Ardoise Studio',
    category: 'western',
    description: 'Ardoise sombre moderne haute lisibilité pour écrans OLED.',
    boardBg: '#0f172a',
    bgGradient: ['#1e293b', '#0f172a', '#0f172a', '#020617'],
    boardBorder: '#475569',
    borderTrim: '#64748b',
    gridLine: '#64748b',
    riverText: '#94a3b8',
    riverLabel: { left: 'RIVER', right: 'RIVIÈRE' },
    palaceLine: '#64748b',
    coordColor: '#94a3b8',
    markerColor: '#64748b',
    lastMoveHighlight: 'rgba(56, 189, 248, 0.45)',
    checkAura: 'rgba(239, 68, 68, 0.85)',
  },
  'vintage-leather': {
    id: 'vintage-leather',
    name: 'Cuir Fauve Vintage',
    category: 'western',
    description: 'Cuir vieilli patiné aux tons terre de sienne et caramel.',
    boardBg: '#c58f5e',
    bgGradient: ['#dfb284', '#d4a373', '#c58f5e', '#a8703d'],
    boardBorder: '#3a1e0b',
    borderTrim: '#3a1e0b',
    gridLine: '#341b0a',
    riverText: '#341b0a',
    riverLabel: { left: 'RIVER', right: 'RIVIÈRE' },
    palaceLine: '#341b0a',
    coordColor: '#4d280e',
    markerColor: '#341b0a',
    lastMoveHighlight: 'rgba(245, 158, 11, 0.5)',
    checkAura: 'rgba(239, 68, 68, 0.75)',
  },

  // Fantasy Boards
  'child-drawing-board': {
    id: 'child-drawing-board',
    name: "Dessin d'Enfant",
    category: 'fantasy',
    description:
      'Feuille de dessin canson aux tracés feutre et crayon, rivière animée de poissons et décorations naïves.',
    boardBg: '#faf7ee',
    bgGradient: ['#fffef9', '#fbf8f0', '#f6f1e3', '#ebe4ce'],
    boardBorder: '#e11d48',
    borderTrim: '#2563eb',
    gridLine: '#2563eb',
    riverText: '#0284c7',
    riverLabel: { left: 'RIVIÈRE', right: 'RIVIÈRE' },
    palaceLine: '#f59e0b',
    coordColor: '#e11d48',
    markerColor: '#10b981',
    lastMoveHighlight: 'rgba(251, 191, 36, 0.55)',
    checkAura: 'rgba(239, 68, 68, 0.85)',
    isChildDrawing: true,
  },
};

/** Classic wood board theme used as the board-theme fallback. */
export const CLASSIC_WOOD_BOARD = BOARD_THEMES['classic-wood']!;

/* ==========================================================================
   PIECE THEMES DEFINITIONS
   ========================================================================== */

export const PIECE_THEMES: Record<string, PieceTheme> = {
  // Chinese Pieces
  'traditional-wood': {
    id: 'traditional-wood',
    name: 'Bois Traditionnel',
    category: 'chinese',
    description: 'Caractères sinogrammes classiques gravés sur disques de bois ivoire.',
    styleMode: 'traditional',
    fontFamily: '"Noto Serif SC", serif',
    redDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    redRimColor: '#a83232',
    redTextColor: '#dc2626',
    redTextShadow: 'rgba(239, 68, 68, 0.4)',
    blackDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    blackRimColor: '#334155',
    blackTextColor: '#0f172a',
    blackTextShadow: 'rgba(15, 23, 42, 0.3)',
    highlightColor: '#fffdfa',
  },
  'ink-calligraphy': {
    id: 'ink-calligraphy',
    name: 'Encre de Chine Calligraphique',
    category: 'chinese',
    description: 'Calligraphie noire profonde et cinnabre sur jetons ivoire doux.',
    styleMode: 'traditional',
    fontFamily: '"Noto Serif SC", serif',
    redDiscGradient: ['#ffffff', '#faf7f0', '#f0e8d3', '#ddd1b5'],
    redRimColor: '#991b1b',
    redTextColor: '#b91c1c',
    redTextShadow: 'rgba(185, 28, 28, 0.35)',
    blackDiscGradient: ['#ffffff', '#faf7f0', '#f0e8d3', '#ddd1b5'],
    blackRimColor: '#1c1917',
    blackTextColor: '#09090b',
    blackTextShadow: 'rgba(0, 0, 0, 0.45)',
    highlightColor: '#ffffff',
  },
  'carved-jade': {
    id: 'carved-jade',
    name: 'Pierres Précieuses (Jade & Rubis)',
    category: 'chinese',
    description: 'Jetons en jade néphrite vert pour les Noirs et rubis carmin pour les Rouges.',
    styleMode: 'traditional',
    fontFamily: '"Noto Serif SC", serif',
    redDiscGradient: ['#fecdd3', '#f43f5e', '#be123c', '#881337'],
    redRimColor: '#fbbf24',
    redTextColor: '#ffffff',
    redTextShadow: 'rgba(0, 0, 0, 0.5)',
    blackDiscGradient: ['#a7f3d0', '#10b981', '#047857', '#064e3b'],
    blackRimColor: '#fbbf24',
    blackTextColor: '#f0fdf4',
    blackTextShadow: 'rgba(0, 0, 0, 0.6)',
    highlightColor: '#fef08a',
  },
  'imperial-gold': {
    id: 'imperial-gold',
    name: 'Or & Laque Impériale',
    category: 'chinese',
    description: 'Laque cinnabre et onyx avec caractères dorés à la feuille.',
    styleMode: 'traditional',
    fontFamily: '"Noto Serif SC", serif',
    redDiscGradient: ['#ef4444', '#dc2626', '#991b1b', '#7f1d1d'],
    redRimColor: '#f59e0b',
    redTextColor: '#fef08a',
    redTextShadow: 'rgba(0, 0, 0, 0.65)',
    blackDiscGradient: ['#334155', '#1e293b', '#0f172a', '#020617'],
    blackRimColor: '#f59e0b',
    blackTextColor: '#fef08a',
    blackTextShadow: 'rgba(0, 0, 0, 0.75)',
    highlightColor: '#fef08a',
  },

  // Western Pieces
  'western-wood': {
    id: 'western-wood',
    name: 'WXF International (Bois)',
    category: 'western',
    description: 'Notation officielle WXF bilingue (lettres occidentales et caractères chinois).',
    styleMode: 'western',
    fontFamily: '"Cinzel", "Inter", sans-serif',
    redDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    redRimColor: '#a83232',
    redTextColor: '#dc2626',
    redTextShadow: 'rgba(239, 68, 68, 0.4)',
    blackDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    blackRimColor: '#334155',
    blackTextColor: '#0f172a',
    blackTextShadow: 'rgba(15, 23, 42, 0.3)',
    highlightColor: '#fffdfa',
  },
  'chess-icons': {
    id: 'chess-icons',
    name: 'Icônes Échecs Illustrées',
    category: 'western',
    description:
      'Piktogrammes vectoriels illustrés (Couronne, Garde, Éléphant, Cavalier, Tour, Canon, Pion).',
    styleMode: 'icons',
    fontFamily: '"Inter", sans-serif',
    redDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    redRimColor: '#a83232',
    redTextColor: '#dc2626',
    redTextShadow: 'rgba(239, 68, 68, 0.4)',
    blackDiscGradient: ['#fffdfa', '#f7eedb', '#e2caa2', '#c8ad81'],
    blackRimColor: '#334155',
    blackTextColor: '#0f172a',
    blackTextShadow: 'rgba(15, 23, 42, 0.3)',
    highlightColor: '#fffdfa',
  },
  'modern-flat': {
    id: 'modern-flat',
    name: 'Moderne Minimaliste',
    category: 'western',
    description: 'Design contemporain épuré à fort contraste blanc pur et noir graphite.',
    styleMode: 'western',
    fontFamily: '"Inter", -apple-system, sans-serif',
    redDiscGradient: ['#ffffff', '#ffffff', '#fee2e2', '#fecaca'],
    redRimColor: '#dc2626',
    redTextColor: '#b91c1c',
    redTextShadow: 'rgba(220, 38, 38, 0.3)',
    blackDiscGradient: ['#334155', '#1e293b', '#0f172a', '#020617'],
    blackRimColor: '#64748b',
    blackTextColor: '#f8fafc',
    blackTextShadow: 'rgba(0, 0, 0, 0.7)',
    highlightColor: '#38bdf8',
  },
  'royal-marble': {
    id: 'royal-marble',
    name: 'Marbre & Quartz Grand Maître',
    category: 'western',
    description: 'Jetons marbrés aux reflets albâtre et nacre pour tournois prestigieux.',
    styleMode: 'western',
    fontFamily: '"Cinzel", "Inter", sans-serif',
    redDiscGradient: ['#ffffff', '#ffe4e6', '#fecdd3', '#fda4af'],
    redRimColor: '#be123c',
    redTextColor: '#9f1239',
    redTextShadow: 'rgba(159, 18, 57, 0.3)',
    blackDiscGradient: ['#475569', '#334155', '#1e293b', '#0f172a'],
    blackRimColor: '#94a3b8',
    blackTextColor: '#f8fafc',
    blackTextShadow: 'rgba(0, 0, 0, 0.6)',
    highlightColor: '#fda4af',
  },

  // Fantasy Pieces
  'child-drawing-pieces': {
    id: 'child-drawing-pieces',
    name: "Dessin d'Enfant (Crayons)",
    category: 'fantasy',
    description:
      'Disques de papier découpé aux bordures feutre, ornés de pictogrammes naïfs colorés et parfaitement distincts.',
    styleMode: 'icons',
    iconSet: 'child-drawing',
    fontFamily: '"Comic Sans MS", "Chalkboard SE", "Inter", sans-serif',
    redDiscGradient: ['#ffffff', '#fffbf2', '#fef5e4', '#f7ebd0'],
    redRimColor: '#e11d48',
    redTextColor: '#dc2626',
    redTextShadow: 'rgba(225, 29, 72, 0.25)',
    blackDiscGradient: ['#ffffff', '#f8fafc', '#eff6ff', '#dbeafe'],
    blackRimColor: '#2563eb',
    blackTextColor: '#1d4ed8',
    blackTextShadow: 'rgba(37, 99, 235, 0.25)',
    highlightColor: '#facc15',
  },
};

/** Traditional wood piece theme used as the piece-theme fallback. */
export const DEFAULT_PIECE_THEME = PIECE_THEMES['traditional-wood']!;

/* ==========================================================================
   THEME PRESETS (CHINESE & WESTERN CATEGORIES)
   ========================================================================== */

export const CHINESE_PRESETS: ThemePreset[] = [
  {
    id: 'chinese-classic',
    name: 'Classique Dynastique',
    category: 'chinese',
    description: 'Plateau en bois noble traditionnel et pièces calligraphiées bicolores.',
    boardThemeId: 'classic-wood',
    pieceThemeId: 'traditional-wood',
    badge: 'Populaire',
  },
  {
    id: 'chinese-bamboo',
    name: 'Bambou & Calligraphie',
    category: 'chinese',
    description: 'Plateau bambou naturel et sinogrammes gravés aux tons doux.',
    boardThemeId: 'bamboo',
    pieceThemeId: 'traditional-wood',
  },
  {
    id: 'chinese-ink',
    name: 'Encre & Parchemin',
    category: 'chinese',
    description:
      'Papier de riz sépia antique et calligraphie traditionnelle à l’encre noire et cinnabre.',
    boardThemeId: 'ink-parchment',
    pieceThemeId: 'ink-calligraphy',
    badge: 'Zen',
  },
  {
    id: 'chinese-jade',
    name: 'Jade Impérial',
    category: 'chinese',
    description:
      'Échiquier de jade vert céladon et pièces précieuses rubis et néphrite serties d’or.',
    boardThemeId: 'imperial-jade',
    pieceThemeId: 'carved-jade',
    badge: 'Prestige',
  },
  {
    id: 'chinese-lacquer',
    name: 'Cité Interdite (Laque & Or)',
    category: 'chinese',
    description: 'Somptueuse laque rouge cinnabre et or royal de la cour impériale.',
    boardThemeId: 'red-lacquer',
    pieceThemeId: 'imperial-gold',
    badge: 'Impérial',
  },
];

/** Ready-to-use combinations of Western-style themes. */
export const WESTERN_PRESETS: ThemePreset[] = [
  {
    id: 'western-tournament',
    name: 'Tournoi WXF International',
    category: 'western',
    description:
      'Notation officielle WXF bilingue sur échiquier en noyer classique de compétition.',
    boardThemeId: 'walnut',
    pieceThemeId: 'western-wood',
    badge: 'Officiel',
  },
  {
    id: 'western-icons',
    name: 'Échiquier Graphique Illustré',
    category: 'western',
    description:
      'Icônes occidentales vectorielles universelles (Couronne, Garde, Cavalier, Tour, Canon, Pion).',
    boardThemeId: 'classic-wood',
    pieceThemeId: 'chess-icons',
    badge: 'Accessible',
  },
  {
    id: 'western-marble',
    name: 'Marbre & Albâtre',
    category: 'western',
    description: 'Échiquier en marbre contemporain épuré avec pièces quartz et albâtre poli.',
    boardThemeId: 'marble-white',
    pieceThemeId: 'royal-marble',
  },
  {
    id: 'western-studio',
    name: 'Studio Ardoise Sombre',
    category: 'western',
    description: 'Design moderne haute précision sombre avec lettrage contrasté noir et blanc.',
    boardThemeId: 'slate-dark',
    pieceThemeId: 'modern-flat',
    badge: 'OLED',
  },
  {
    id: 'western-vintage',
    name: 'Club Cuir Fauve',
    category: 'western',
    description: 'Ambiance feutrée en cuir fauve patiné avec lettrage WXF chaleureux.',
    boardThemeId: 'vintage-leather',
    pieceThemeId: 'western-wood',
  },
];

/** Ready-to-use combinations of fantasy-style themes. */
export const FANTASY_PRESETS: ThemePreset[] = [
  {
    id: 'child-drawing',
    name: "Dessin d'Enfant",
    category: 'fantasy',
    description:
      'Univers naïf et joyeux aux feutres et crayons de couleur, disques de papier découpé et rivière illustrée.',
    boardThemeId: 'child-drawing-board',
    pieceThemeId: 'child-drawing-pieces',
    badge: 'Nouveau',
  },
];

/** All built-in board and piece theme combinations. */
export const ALL_PRESETS: ThemePreset[] = [
  ...CHINESE_PRESETS,
  ...WESTERN_PRESETS,
  ...FANTASY_PRESETS,
];

/* ==========================================================================
   DEFAULT STATE & RESOLVERS
   ========================================================================== */

export const DEFAULT_THEME_STATE: BoardPieceThemeState = {
  category: 'chinese',
  presetId: 'chinese-classic',
  boardThemeId: 'classic-wood',
  pieceThemeId: 'traditional-wood',
};

/** Local-storage key for the selected board and piece themes. */
export const BOARD_PIECE_THEME_STORAGE_KEY = 'xiangqi-forge_theme_configuration';
/** Local-storage key for board-coordinate visibility. */
export const BOARD_SHOW_COORDINATES_STORAGE_KEY = 'xiangqi-forge_show_coordinates';

/** Looks up a board theme, falling back to the classic wood board for unknown IDs. */
export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES[id] ?? BOARD_THEMES['classic-wood']!;
}

/** Looks up a piece theme, falling back to traditional wood pieces for unknown IDs. */
export function getPieceTheme(id: string): PieceTheme {
  return PIECE_THEMES[id] ?? PIECE_THEMES['traditional-wood']!;
}

/** Finds a built-in theme preset by ID. */
export function getPreset(id: string): ThemePreset | undefined {
  return ALL_PRESETS.find((p) => p.id === id);
}

let memoryStore: Record<string, string> = {};

/** Returns browser storage or a memory-backed fallback for non-browser contexts. */
export function getThemeStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, val: string) => void;
  removeItem: (key: string) => void;
  clear?: () => void;
} {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.getItem('__test__');
      return window.localStorage;
    }
  } catch {
    // Fall back to memory store
  }

  return {
    getItem: (key: string) => memoryStore[key] ?? null,
    setItem: (key: string, val: string) => {
      memoryStore[key] = val;
    },
    removeItem: (key: string) => {
      delete memoryStore[key];
    },
    clear: () => {
      memoryStore = {};
    },
  };
}

/** Loads and validates the stored theme selection, defaulting on malformed data. */
export function loadStoredBoardPieceTheme(): BoardPieceThemeState {
  try {
    const raw = getThemeStorage().getItem(BOARD_PIECE_THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_STATE };
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      (parsed.category === 'chinese' ||
        parsed.category === 'western' ||
        parsed.category === 'fantasy' ||
        parsed.category === 'personalized') &&
      typeof parsed.boardThemeId === 'string' &&
      BOARD_THEMES[parsed.boardThemeId] &&
      typeof parsed.pieceThemeId === 'string' &&
      PIECE_THEMES[parsed.pieceThemeId]
    ) {
      return {
        category: parsed.category,
        // Preset ids are validated against the built-in catalog, the same way
        // boardThemeId/pieceThemeId are: an unknown persisted id would key a
        // missing `themeModal.presets.<id>.*` translation entry.
        presetId:
          typeof parsed.presetId === 'string' && ALL_PRESETS.some((p) => p.id === parsed.presetId)
            ? parsed.presetId
            : null,
        boardThemeId: parsed.boardThemeId,
        pieceThemeId: parsed.pieceThemeId,
      };
    }
  } catch {
    // Fall back to default on error
  }
  return { ...DEFAULT_THEME_STATE };
}

/** Persists the active board and piece theme selection. */
export function saveStoredBoardPieceTheme(state: BoardPieceThemeState): void {
  try {
    getThemeStorage().setItem(BOARD_PIECE_THEME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or disabled storage errors
  }
}

/** Loads the coordinate-visibility preference, defaulting to visible. */
export function loadStoredShowCoordinates(): boolean {
  try {
    const raw = getThemeStorage().getItem(BOARD_SHOW_COORDINATES_STORAGE_KEY);
    if (raw === null || raw === undefined) return true;
    return raw === 'true' || raw === '1';
  } catch {
    return true;
  }
}

/** Persists whether board coordinates should be displayed. */
export function saveStoredShowCoordinates(show: boolean): void {
  try {
    getThemeStorage().setItem(BOARD_SHOW_COORDINATES_STORAGE_KEY, show ? 'true' : 'false');
  } catch {
    // Ignore storage quota or disabled storage errors
  }
}
