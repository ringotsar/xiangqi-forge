/**
 * Data types, geometry constants, scenario presets, and pure helpers for the
 * target interactive board lab (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import {
  BOARD_THEMES,
  PIECE_THEMES,
  parseRgbaString,
  type BoardTheme,
  type PieceTheme,
} from '@xiangqi-forge/design';
import type { Piece, PieceType } from '@xiangqi-forge/core/xiangqi-core';

export const BOARD_MARGIN = 68;
export const BOARD_CELL = 56;
export const PIECE_RADIUS = 24;
export const BOARD_COLS = 9;
export const BOARD_ROWS = 10;
export const BOARD_FILES = 'abcdefghi';
export const LABEL_TOP = 35;
export const LABEL_BOTTOM = 611;

export const xOf = (col: number): number => BOARD_MARGIN + col * BOARD_CELL;
export const yOf = (row: number): number => BOARD_MARGIN + row * BOARD_CELL;

export type GameLayerKey =
  | 'lastFrom'
  | 'lastTo'
  | 'lastCapture'
  | 'lastTrail'
  | 'aura'
  | 'selection'
  | 'legalEmpty'
  | 'legalCapture';

export type AnalysisLayerKey =
  'bestMove' | 'multiPv' | 'threatArrow' | 'expectedReply' | 'openingBook' | 'threatenedPieces';

export type LayerKey = GameLayerKey | AnalysisLayerKey;
export type HighlightSource = 'code' | 'theme';
export type BoardScenarioKey = 'current' | 'multipv' | 'threat' | 'reply' | 'opening' | 'all';

export interface LayerConfig {
  readonly on: boolean;
  readonly color: string;
  readonly alpha: number;
}

export type BoardLabState = Readonly<Record<LayerKey, LayerConfig>>;

export interface LayerDefinition<K extends LayerKey = LayerKey> {
  readonly key: K;
  readonly label: string;
  readonly fillable: boolean;
  readonly isArrow: boolean;
}

export interface LabPiece {
  readonly id: string;
  readonly zh: string;
  readonly wxf: 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P';
  readonly coreType: PieceType;
  readonly icon: string;
  readonly red: boolean;
  readonly c: number;
  readonly r: number;
}

export const BOARD_THEME_LIST: readonly BoardTheme[] = Object.values(BOARD_THEMES);
export const PIECE_THEME_LIST: readonly PieceTheme[] = Object.values(PIECE_THEMES);

export const GAME_LAYERS: readonly LayerDefinition<GameLayerKey>[] = [
  { key: 'lastFrom', label: 'Dernier coup, départ', fillable: true, isArrow: false },
  { key: 'lastTo', label: 'Dernier coup, arrivée', fillable: true, isArrow: false },
  { key: 'lastCapture', label: 'Dernier coup, arrivée (capture)', fillable: true, isArrow: false },
  { key: 'lastTrail', label: 'Trajet du dernier coup', fillable: true, isArrow: false },
  { key: 'aura', label: "Aura d'échec (général)", fillable: true, isArrow: false },
  { key: 'selection', label: 'Sélection', fillable: false, isArrow: false },
  { key: 'legalEmpty', label: 'Coup légal, case vide', fillable: true, isArrow: false },
  { key: 'legalCapture', label: 'Coup légal, capture', fillable: true, isArrow: false },
];

export const ANALYSIS_LAYERS: readonly LayerDefinition<AnalysisLayerKey>[] = [
  { key: 'bestMove', label: 'Meilleur coup (PV #1)', fillable: true, isArrow: true },
  { key: 'multiPv', label: 'Variantes secondaires (Multi-PV)', fillable: true, isArrow: true },
  {
    key: 'threatArrow',
    label: 'Flèche de menace (trait adverse)',
    fillable: true,
    isArrow: true,
  },
  { key: 'expectedReply', label: 'Réponse attendue (1 → 2)', fillable: true, isArrow: true },
  {
    key: 'openingBook',
    label: "Suite d'ouverture (fréquence)",
    fillable: true,
    isArrow: true,
  },
  {
    key: 'threatenedPieces',
    label: 'Pièces menacées (en prise)',
    fillable: true,
    isArrow: false,
  },
];

export const DEFAULT_LAB_STATE: BoardLabState = {
  lastFrom: { on: true, color: '#007f9a', alpha: 0.12 },
  lastTo: { on: true, color: '#10b981', alpha: 0.25 },
  lastCapture: { on: true, color: '#f59e0b', alpha: 0.28 },
  lastTrail: { on: true, color: '#007f9a', alpha: 1 },
  aura: { on: true, color: '#ef4444', alpha: 0.35 },
  selection: { on: true, color: '#334155', alpha: 1 },
  legalEmpty: { on: true, color: '#0284c7', alpha: 0.25 },
  legalCapture: { on: true, color: '#ef4444', alpha: 0.2 },
  bestMove: { on: true, color: '#06b6d4', alpha: 0.9 },
  multiPv: { on: true, color: '#06b6d4', alpha: 0.75 },
  threatArrow: { on: true, color: '#e11d48', alpha: 0.68 },
  expectedReply: { on: true, color: '#8b5cf6', alpha: 0.9 },
  openingBook: { on: true, color: '#059669', alpha: 0.75 },
  threatenedPieces: { on: true, color: '#f97316', alpha: 0.95 },
};

export const SCENARIO_OPTIONS: readonly {
  readonly key: BoardScenarioKey;
  readonly label: string;
  readonly activeLayers: readonly AnalysisLayerKey[];
}[] = [
  { key: 'current', label: 'Jeu + meilleur coup', activeLayers: ['bestMove'] },
  { key: 'multipv', label: 'Multi-PV', activeLayers: ['bestMove', 'multiPv'] },
  { key: 'threat', label: 'Menace + en prise', activeLayers: ['threatArrow', 'threatenedPieces'] },
  { key: 'reply', label: 'Réponse 1 → 2', activeLayers: ['bestMove', 'expectedReply'] },
  { key: 'opening', label: 'Ouverture', activeLayers: ['openingBook'] },
  {
    key: 'all',
    label: 'Tout afficher',
    activeLayers: [
      'bestMove',
      'multiPv',
      'threatArrow',
      'expectedReply',
      'openingBook',
      'threatenedPieces',
    ],
  },
];

export const PIECES_START: readonly LabPiece[] = [
  { id: 'r-king', zh: '帥', wxf: 'K', coreType: 'k', icon: '♚', red: true, c: 4, r: 9 },
  { id: 'b-king', zh: '將', wxf: 'K', coreType: 'k', icon: '♚', red: false, c: 4, r: 0 },
  { id: 'r-horse', zh: '馬', wxf: 'H', coreType: 'h', icon: '♞', red: true, c: 7, r: 9 },
  { id: 'r-cannon', zh: '炮', wxf: 'C', coreType: 'c', icon: '◎', red: true, c: 1, r: 7 },
  { id: 'b-screen', zh: '卒', wxf: 'P', coreType: 'p', icon: '♟', red: false, c: 1, r: 5 },
  { id: 'b-rook', zh: '車', wxf: 'R', coreType: 'r', icon: '♜', red: false, c: 4, r: 3 },
  { id: 'b-pawn', zh: '卒', wxf: 'P', coreType: 'p', icon: '♟', red: false, c: 1, r: 2 },
  { id: 'b-cannon', zh: '砲', wxf: 'C', coreType: 'c', icon: '◎', red: false, c: 7, r: 2 },
  { id: 'r-pawn', zh: '兵', wxf: 'P', coreType: 'p', icon: '♟', red: true, c: 4, r: 7 },
];

function firstThemeOrThrow<T>(themes: readonly T[], label: string): T {
  const first = themes[0];
  if (!first) {
    throw new Error(`Cannot resolve the default ${label}: the theme catalogue is empty.`);
  }
  return first;
}

export const DEFAULT_BOARD_THEME: BoardTheme =
  BOARD_THEMES['classic-wood'] ?? firstThemeOrThrow(BOARD_THEME_LIST, 'board theme');
export const DEFAULT_PIECE_THEME: PieceTheme =
  PIECE_THEMES['traditional-wood'] ?? firstThemeOrThrow(PIECE_THEME_LIST, 'piece theme');

/** Converts a `#rgb`/`#rrggbb` colour and alpha `[0, 1]` into an SVG/CSS `rgba(...)` string. */
export function hexToRgba(hex: string, alpha: number): string {
  const parsed = parseRgbaString(hex);
  if (!parsed) return `rgba(0,0,0,${alpha})`;
  const n = Number.parseInt(parsed.hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Extracts highlight `[hex, alpha]` overrides from a `BoardTheme` entry. */
export function applyHighlightSource(
  prev: BoardLabState,
  source: HighlightSource,
  theme: BoardTheme,
): BoardLabState {
  if (source === 'theme') {
    const lastMove = parseRgbaString(theme.lastMoveHighlight) ?? {
      hex: DEFAULT_LAB_STATE.lastFrom.color,
      alpha: DEFAULT_LAB_STATE.lastFrom.alpha,
    };
    const aura = parseRgbaString(theme.checkAura) ?? {
      hex: DEFAULT_LAB_STATE.aura.color,
      alpha: DEFAULT_LAB_STATE.aura.alpha,
    };
    return {
      ...prev,
      lastFrom: { ...prev.lastFrom, color: lastMove.hex, alpha: lastMove.alpha },
      lastTo: { ...prev.lastTo, color: lastMove.hex, alpha: lastMove.alpha },
      aura: { ...prev.aura, color: aura.hex, alpha: aura.alpha },
    };
  }
  return {
    ...prev,
    lastFrom: {
      ...prev.lastFrom,
      color: DEFAULT_LAB_STATE.lastFrom.color,
      alpha: DEFAULT_LAB_STATE.lastFrom.alpha,
    },
    lastTo: {
      ...prev.lastTo,
      color: DEFAULT_LAB_STATE.lastTo.color,
      alpha: DEFAULT_LAB_STATE.lastTo.alpha,
    },
    aura: {
      ...prev.aura,
      color: DEFAULT_LAB_STATE.aura.color,
      alpha: DEFAULT_LAB_STATE.aura.alpha,
    },
  };
}

/** Builds a core `Piece[][]` matrix indexed by core row (`0` = red back rank). */
export function toCoreBoard(pieces: readonly LabPiece[]): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array.from({ length: BOARD_ROWS }, () =>
    Array<Piece | null>(BOARD_COLS).fill(null),
  );
  for (const p of pieces) {
    const row = board[BOARD_ROWS - 1 - p.r];
    if (row) {
      row[p.c] = { id: p.id, type: p.coreType, color: p.red ? 'red' : 'black' };
    }
  }
  return board;
}

/** Reports any resting piece overlapping a column coordinate label. */
export function findCoordinateOverlaps(pieces: readonly LabPiece[]): string[] {
  const hits: string[] = [];
  for (const p of pieces) {
    const px = xOf(p.c);
    const py = yOf(p.r);
    for (let c = 0; c < BOARD_COLS; c++) {
      const file = BOARD_FILES[c] ?? '';
      for (const base of [LABEL_TOP, LABEL_BOTTOM]) {
        const x0 = xOf(c) - 7;
        const x1 = xOf(c) + 7;
        const y0 = base - 10;
        const y1 = base + 3;
        const dx = Math.max(x0 - px, 0, px - x1);
        const dy = Math.max(y0 - py, 0, py - y1);
        if (dx * dx + dy * dy < PIECE_RADIUS * PIECE_RADIUS) {
          hits.push(`${p.zh} sur ${file}`);
        }
      }
    }
  }
  return hits;
}
