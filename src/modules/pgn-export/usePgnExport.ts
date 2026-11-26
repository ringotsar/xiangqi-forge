/**
 * Adapts the parsed game and current mode into application-ready PGN export actions.
 *
 * @remarks
 * The hook coordinates React memoization and downloading; PGN formatting rules
 * remain in the serializer.
 *
 * @packageDocumentation
 */
import { useMemo, useCallback } from 'react';
import { exportXiangqiPgn } from '@xiangqi-forge/core/pgn-export';
import { BOT_ENGINE_NAME } from '@xiangqi-forge/core/game-mode';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import type { GameMode } from '@xiangqi-forge/core/game-mode';
import type { GameResult } from '@xiangqi-forge/core/solo-game';
import { downloadPgnFile } from './download-pgn';
import { useI18n } from '../i18n';

/** Inputs used to compose a PGN export for the current game. */
export interface UsePgnExportOptions {
  readonly parsedPgn: ParsedPgn;
  readonly currentPly?: number | undefined;
  readonly gameMode: GameMode;
  readonly gameResult: GameResult | null;
}

/** PGN text and download action returned by {@link usePgnExport}. */
export interface PgnExportSession {
  readonly currentPgnText: string;
  readonly handleDownloadPgn: () => void;
}

/**
 * Builds a PGN document from the parsed main line and exposes a download action.
 *
 * @param options Parsed game, mode, and the result of the game when it has ended.
 * @returns Formatted PGN text and a browser download callback.
 * @remarks
 * The complete main line is exported regardless of the currently displayed ply.
 */
export function usePgnExport(options: UsePgnExportOptions): PgnExportSession {
  const { parsedPgn, gameMode, gameResult } = options;
  const { t } = useI18n();

  const currentPgnText = useMemo(() => {
    // Export full game mainline moves.
    // Previously, slicing by currentPly caused exported PGN files to be completely empty of moves
    // whenever currentPly was reset to 0 (such as when starting a Game Review / Bilan de Partie)
    // or truncated if the user navigated back in the move history.
    const nodesToExport = parsedPgn.mainLine;
    const pgnMoves = nodesToExport.map((n) => n.move);
    const resultStr = gameResult
      ? gameResult.resultScore
      : (parsedPgn.metadata.result as '1-0' | '0-1' | '1/2-1/2' | '*');
    const termination = gameResult ? gameResult.terminationCode : parsedPgn.headers['Termination'];

    const eventVsBot = t('gameRecord.eventVsBot').replace('{bot}', BOT_ENGINE_NAME);
    const eventName =
      gameMode === 'humanVsBot'
        ? parsedPgn.metadata.event || eventVsBot
        : gameMode === 'humanVsHumanLocal'
          ? parsedPgn.metadata.event || t('gameRecord.eventLocal')
          : gameMode === 'botVsBot'
            ? parsedPgn.metadata.event || t('gameRecord.eventSimulation')
            : parsedPgn.metadata.event || eventVsBot;

    const redType =
      parsedPgn.headers['RedType'] ||
      parsedPgn.headers['WhiteType'] ||
      parsedPgn.metadata.redType ||
      parsedPgn.metadata.whiteType;
    const blackType = parsedPgn.headers['BlackType'] || parsedPgn.metadata.blackType;
    const redEngine =
      parsedPgn.headers['RedEngine'] ||
      parsedPgn.headers['WhiteEngine'] ||
      parsedPgn.metadata.redEngine ||
      parsedPgn.metadata.whiteEngine;
    const blackEngine = parsedPgn.headers['BlackEngine'] || parsedPgn.metadata.blackEngine;
    const redTitle =
      parsedPgn.headers['RedTitle'] ||
      parsedPgn.headers['WhiteTitle'] ||
      parsedPgn.metadata.redTitle ||
      parsedPgn.metadata.whiteTitle;
    const blackTitle = parsedPgn.headers['BlackTitle'] || parsedPgn.metadata.blackTitle;

    return exportXiangqiPgn({
      event: eventName,
      site: 'Xiangqi Forge',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      round: '1',
      redPlayer: parsedPgn.metadata.red || t('playerRow.human'),
      blackPlayer: parsedPgn.metadata.black || BOT_ENGINE_NAME,
      redElo: parsedPgn.metadata.redElo,
      blackElo: parsedPgn.metadata.blackElo,
      redType,
      blackType,
      redEngine,
      blackEngine,
      redTitle,
      blackTitle,
      result: resultStr,
      termination,
      initialFen: parsedPgn.initialFen,
      timeControl: parsedPgn.headers['TimeControl'],
      moves: pgnMoves,
      annotatedNodes: nodesToExport,
      notationType: 'wxf',
    });
  }, [parsedPgn, gameMode, gameResult, t]);

  const handleDownloadPgn = useCallback(() => {
    const filename = `xiangqi_${gameMode}_${new Date().toISOString().slice(0, 10)}.pgn`;
    downloadPgnFile(filename, currentPgnText);
  }, [gameMode, currentPgnText]);

  return {
    currentPgnText,
    handleDownloadPgn,
  };
}
