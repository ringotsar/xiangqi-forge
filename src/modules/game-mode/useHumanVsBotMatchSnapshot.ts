/**
 * Snapshot of a live humanVsBot match, so the user can leave and resume it.
 *
 * @remarks
 * Extracted from `useGameModeController`, which passes its session refs and
 * state in; the snapshot content is unchanged. The engine build the match
 * actually plays with is recorded so a resumed game cannot silently switch
 * engine because settings changed meanwhile.
 *
 * @packageDocumentation
 */
import type { MutableRefObject } from 'react';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import type { HumanVsBotMatchSnapshot } from '@xiangqi-forge/core/game-mode';
import {
  getDifficultyConfig,
  type BotPresetDifficulty,
  type BotCustomSettings,
  type GameResult,
} from '../solo-game';
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import { engineService } from '../engine/engine-service';
import { opponentResourcesFrom } from '../engine/opponent-engine';
import type { useGameClock } from '../time-control/useGameClock';

/** Session state the snapshot is cut from. */
export interface HumanVsBotMatchSnapshotOptions {
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  gameResultRef: MutableRefObject<GameResult | null>;
  humanColorRef: MutableRefObject<PieceColor>;
  soloOpponentRef: MutableRefObject<SoloOpponent | null>;
  soloResourcesRef: MutableRefObject<SoloEngineResources | null>;
  parsedPgn: ParsedPgn;
  pickedDifficulty: BotPresetDifficulty;
  customBotSettings: BotCustomSettings;
  captureClock: ReturnType<typeof useGameClock>['capture'];
}

/** Cuts a resumable snapshot of the live humanVsBot match. */
export function useHumanVsBotMatchSnapshot(options: HumanVsBotMatchSnapshotOptions): {
  captureHumanVsBotMatch: () => HumanVsBotMatchSnapshot | null;
} {
  const {
    modeRef,
    matchStatusRef,
    gameResultRef,
    humanColorRef,
    soloOpponentRef,
    soloResourcesRef,
    parsedPgn,
    pickedDifficulty,
    customBotSettings,
    captureClock,
  } = options;

  /** Capture the live head, even when the player is browsing an earlier move. */
  const captureHumanVsBotMatch = (): HumanVsBotMatchSnapshot | null => {
    if (
      modeRef.current !== 'humanVsBot' ||
      matchStatusRef.current !== 'playing' ||
      gameResultRef.current
    ) {
      return null;
    }
    const clock = captureClock();
    if (!clock || parsedPgn.initialFen !== INITIAL_XIANGQI_FEN) return null;
    const head = parsedPgn.mainLine.at(-1);
    const {
      nodes,
      depth,
      movetimeMs,
      minMoveDelayMs,
      multiPv,
      skillLevel,
      drawAcceptanceThresholdCp,
    } = getDifficultyConfig(pickedDifficulty, customBotSettings);
    return {
      version: 1,
      humanColor: humanColorRef.current,
      turn: head?.turn === 'red' ? 'black' : 'red',
      moves: parsedPgn.mainLine.map(({ move: { from, to } }) => ({ from, to })),
      fen: head?.move.fenAfter ?? parsedPgn.initialFen,
      opponent: {
        persona: pickedDifficulty,
        nodes,
        depth,
        movetimeMs,
        minMoveDelayMs,
        multiPv,
        skillLevel,
        drawAcceptanceThresholdCp,
        ...soloOpponentRef.current,
        // Record the build this match actually plays with, so a resumed game
        // does not silently switch engine because settings changed meanwhile.
        engine:
          soloOpponentRef.current?.engine ??
          soloResourcesRef.current?.engine ??
          opponentResourcesFrom(engineService.getSettings()).engine,
      },
      clock,
    };
  };

  return { captureHumanVsBotMatch };
}
