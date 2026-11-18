/**
 * Defines the shared Xiangqi board geometry, notation maps, and rule thresholds.
 *
 * @remarks
 * Keep these values independent of UI and runtime state so the pure rules layer
 * remains usable in tests and non-browser callers.
 *
 * @packageDocumentation
 */
import { PieceColor, PieceType } from './types';

/** Standard starting position in Xiangqi FEN notation. */
export const INITIAL_XIANGQI_FEN =
  'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

/** Number of files on a Xiangqi board. */
export const BOARD_COLS = 9;
/** Number of ranks on a Xiangqi board. */
export const BOARD_ROWS = 10;

/** Maps FEN piece letters, including chess aliases, to internal Xiangqi piece types. */
export const PIECE_CHAR_TO_TYPE: Record<string, PieceType> = {
  k: 'k',
  a: 'a',
  b: 'e', // 'b' in FEN is bishop/elephant
  e: 'e',
  n: 'h', // 'n' in FEN is knight/horse
  h: 'h',
  r: 'r',
  c: 'c',
  p: 'p',
};

/** Traditional Chinese display names indexed by side and piece type. */
export const CHINESE_PIECE_NAMES: Record<PieceColor, Record<PieceType, string>> = {
  red: {
    k: '帥',
    a: '仕',
    e: '相',
    h: '傌',
    r: '俥',
    c: '炮',
    p: '兵',
  },
  black: {
    k: '將',
    a: '士',
    e: '象',
    h: '馬',
    r: '車',
    c: '砲',
    p: '卒',
  },
};

/** Western notation letters indexed by internal piece type. */
export const WESTERN_PIECE_NAMES: Record<PieceType, string> = {
  k: 'K',
  a: 'A',
  e: 'E',
  h: 'H',
  r: 'R',
  c: 'C',
  p: 'P',
};

/** Chinese file numerals used for Red's traditional notation. */
export const CHINESE_NUMERALS_RED = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** Full-width file numerals used for Black's traditional notation. */
export const ARABIC_NUMERALS_BLACK = ['１', '２', '３', '４', '５', '６', '７', '８', '９'];
/** ASCII file numerals used in standard notation. */
export const STANDARD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Inclusive board-coordinate bounds of each side's palace. */
export const PALACE_BOUNDS = {
  red: {
    colMin: 3,
    colMax: 5,
    rowMin: 0,
    rowMax: 2,
  },
  black: {
    colMin: 3,
    colMax: 5,
    rowMin: 7,
    rowMax: 9,
  },
};

/**
 * Half-move count at which a player may claim a draw under the 60-move rule.
 */
export const RULE_60_MOVES_CLAIMABLE_PLIES = 120;

/**
 * Half-move count at which the no-capture draw is mandatory.
 */
export const RULE_60_MOVES_MANDATORY_PLIES = 160;
