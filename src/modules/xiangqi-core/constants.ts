import { PieceColor, PieceType } from './types';

export const INITIAL_XIANGQI_FEN = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';

export const BOARD_COLS = 9;
export const BOARD_ROWS = 10;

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

export const WESTERN_PIECE_NAMES: Record<PieceType, string> = {
  k: 'K',
  a: 'A',
  e: 'E',
  h: 'H',
  r: 'R',
  c: 'C',
  p: 'P',
};

export const CHINESE_NUMERALS_RED = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
export const ARABIC_NUMERALS_BLACK = ['１', '２', '３', '４', '５', '６', '７', '８', '９'];
export const STANDARD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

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
 * Nombre de demi-coups sans capture à partir duquel la nulle peut être officiellement revendiquée (自然限着)
 * 60 coups complets = 120 demi-coups sans capture.
 */
export const RULE_60_MOVES_CLAIMABLE_PLIES = 120;

/**
 * Nombre de demi-coups sans capture à partir duquel la nulle est automatiquement et obligatoirement prononcée
 * (Garde-fou anti-blocage / anti-jeu, 80 coups complets = 160 demi-coups sans capture).
 */
export const RULE_60_MOVES_MANDATORY_PLIES = 160;
