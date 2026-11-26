/**
 * Game-screen groups of the translation dictionary: header, status bars,
 * board controls, move history and evaluation.
 *
 * @remarks
 * Per-domain groups of {@link TranslationDictionary}; `types.ts` assembles the
 * groups and stays the import path every consumer uses.
 *
 * @packageDocumentation
 */

/** Strings of the game screen header (title, language and theme controls). */
export interface HeaderDictionary {
  title: string;
  chineseSubtitle: string;
  description: string;
  engineSettings: string;
  loadPgn: string;
  language: string;
  selectLanguage: string;
  theme: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  selectTheme: string;
}

/** Strings of the live engine status banner (depth, speed, best line). */
export interface EngineBannerDictionary {
  remote: string;
  calculating: string;
  idle: string;
  depth: string;
  nps: string;
  altLines: string;
  bestLine: string;
  configureEngine: string;
}

/** Strings of the two player rows (camps, side to move, names). */
export interface PlayerRowDictionary {
  redCamp: string;
  blackCamp: string;
  toMove: string;
  human: string;
  localRed: string;
  localBlack: string;
}

/** Strings of the game context bar. */
export interface GameContextDictionary {
  /** Round of a tournament, as a pattern: `{round}` stands for its number. */
  round: string;
}

/** Strings of the board controls (navigation, flip, notation style, sound). */
export interface GameControlsDictionary {
  firstMove: string;
  prevMove: string;
  play: string;
  pause: string;
  nextMove: string;
  lastMove: string;
  flipBoard: string;
  flipTooltip: string;
  flipViewRed: string;
  flipViewBlack: string;
  speedTooltip: string;
  speedFast: string;
  speedNormal: string;
  speedSlow: string;
  speedAnalysis: string;
  changeStyle: string;
  themeLabel: string;
  themeTooltip: string;
  themeChinese: string;
  themeWxf: string;
  themeIcons: string;
  styleTraditional: string;
  styleWestern: string;
  styleIcons: string;
  shortcuts: string;
  coordinatesLabel: string;
  showCoordinates: string;
  hideCoordinates: string;
  soundOn: string;
  soundOff: string;
  soundEnabled: string;
  soundMuted: string;
}

/** Strings of the move history panel. */
export interface MoveHistoryDictionary {
  title: string;
  halfMoves: string;
  startPos: string;
  red: string;
  black: string;
  noMoves: string;
}

/** Strings embedded in PGN game records (Event titles); caller-localized, builders stay pure. */
export interface GameRecordDictionary {
  /** `{bot}` is substituted with the bot's display name. */
  eventVsBot: string;
  eventLocal: string;
  eventSimulation: string;
}

/** Strings of the evaluation panel (advantage, mate, graph). */
export interface EvaluationDictionary {
  title: string;
  equal: string;
  redAdvantage: string;
  blackAdvantage: string;
  mate: string;
  graphTitle: string;
  advantageTooltip: string;
  moveLabel: string;
}
