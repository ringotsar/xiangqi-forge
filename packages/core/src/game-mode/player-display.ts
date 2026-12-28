/**
 * Derives board-side player identities and clocks from the current match.
 *
 * @remarks
 * Pure presentation data: no React, DOM or translation lookup. The caller
 * supplies already-localized labels, so a language change can be reflected
 * without coupling this calculation to i18n or the board component.
 *
 * @packageDocumentation
 */
import { LOCAL_ENGINE_NAMES } from '../engine/local-engine-names';
import type { PgnMetadata, PieceColor } from '../xiangqi-core';
import type { BotDifficultyConfig, BotPersona } from '../solo-game';
import { isSoloMode, type GameMode, type MatchStatus } from './types';

/** Localized copy used by the player compartments and bot subtitle. */
export interface PlayerDisplayLabels {
  readonly human: string;
  readonly localRed: string;
  readonly localBlack: string;
  readonly redCamp: string;
  readonly blackCamp: string;
  readonly sideRed: string;
  readonly sideBlack: string;
  readonly botTitle: string;
  readonly botDescription: string;
  readonly depthLabel: string;
}

/**
 * Which engine computes a bot's moves, colour-coded by the board UI:
 * `ok` standard engine, `fallback` degraded evaluator, `rust` reserved
 * for the future Rust engine (orange, not produced yet).
 */
export type PlayerEngineStatus = 'ok' | 'fallback' | 'rust';

/** Inputs that affect the board-side representation, independent of React. */
export interface PlayerDisplayInput {
  readonly gameMode: GameMode;
  readonly metadata: Pick<
    PgnMetadata,
    'red' | 'black' | 'redElo' | 'blackElo' | 'redEngine' | 'blackEngine'
  >;
  readonly humanColor: PieceColor;
  readonly botName: string;
  readonly difficulty: Pick<BotDifficultyConfig, 'elo' | 'depth'>;
  readonly persona: Pick<BotPersona, 'avatar'>;
  readonly isBotThinking: boolean;
  /**
   * Latched kind of motor that supplied the bot's last played move:
   * `'fallback'` while it came from the degraded evaluator, `'rust'`
   * reserved for the future Rust engine, `'ok'` (default) otherwise.
   */
  readonly botEngineKind?: PlayerEngineStatus | undefined;
  readonly currentTurn: PieceColor;
  readonly matchStatus: MatchStatus;
  readonly clock: {
    readonly remainingMs: Readonly<Record<PieceColor, number>>;
    readonly activeColor: PieceColor | null;
    readonly flaggedColor: PieceColor | null;
  } | null;
  readonly labels: PlayerDisplayLabels;
}

/** Derives the names, bot markers and clocks rendered around the board. */
export function derivePlayerViews({
  gameMode,
  metadata,
  humanColor,
  botName,
  difficulty,
  persona,
  isBotThinking,
  botEngineKind = 'ok',
  currentTurn,
  matchStatus,
  clock,
  labels,
}: PlayerDisplayInput) {
  const isSolo = isSoloMode(gameMode);
  const botColor = humanColor === 'red' ? 'black' : 'red';
  let botInfo: { title: string; description: string } | undefined;
  if (isSolo) {
    const depthLabel = labels.depthLabel.replace(':', '').trim();
    const meta = `~${difficulty.elo} Elo · ${depthLabel} ${difficulty.depth}`;
    botInfo = {
      title: labels.botTitle,
      description: labels.botDescription ? `${meta}\n${labels.botDescription}` : meta,
    };
  }

  const displayName = (color: PieceColor): string => {
    if (isSolo) return botColor === color ? botName : labels.human;
    if (gameMode === 'humanVsHumanLocal') {
      const name = metadata[color];
      if (name && name !== '?') return name;
      return color === 'red' ? labels.localRed : labels.localBlack;
    }
    if (gameMode === 'botVsBot') {
      const engine = color === 'red' ? metadata.redEngine : metadata.blackEngine;
      const side = color === 'red' ? labels.sideRed : labels.sideBlack;
      const knownEngine = Object.values(LOCAL_ENGINE_NAMES).find((name) => name === engine);
      return `${knownEngine ?? botName} (${side})`;
    }
    return metadata[color] || (color === 'red' ? labels.redCamp : labels.blackCamp);
  };

  const playerFor = (color: PieceColor) => {
    const soloBot = isSolo && botColor === color;
    const isBot = soloBot || gameMode === 'botVsBot';
    const engineStatus: PlayerEngineStatus | undefined = isBot ? botEngineKind : undefined;
    return {
      name: displayName(color),
      avatar: soloBot ? persona.avatar : undefined,
      elo: soloBot ? difficulty.elo : metadata[color === 'red' ? 'redElo' : 'blackElo'],
      subtitle: soloBot ? botInfo?.title : undefined,
      description: soloBot ? botInfo?.description : undefined,
      isBot,
      isThinking: isBot && currentTurn === color && isBotThinking,
      // Engine colour code for the thinking badge/clock: green standard
      // engine, red fallback evaluator (orange = future Rust engine).
      engineStatus,
    };
  };

  const clockFor = (color: PieceColor) => {
    if (!clock || (matchStatus !== 'playing' && matchStatus !== 'ended')) return undefined;
    const remainingMs = clock.remainingMs[color];
    return {
      remainingMs,
      active: clock.activeColor === color,
      flagged: clock.flaggedColor === color,
      low: remainingMs <= 10000,
    };
  };

  const redPlayer = playerFor('red');
  const blackPlayer = playerFor('black');
  return {
    redDisplayName: redPlayer.name,
    blackDisplayName: blackPlayer.name,
    redPlayer,
    blackPlayer,
    isRedBot: redPlayer.isBot,
    isBlackBot: blackPlayer.isBot,
    redClock: clockFor('red'),
    blackClock: clockFor('black'),
  };
}

/** Result consumed by the board, game-review UI and tests. */
export type PlayerViews = ReturnType<typeof derivePlayerViews>;
