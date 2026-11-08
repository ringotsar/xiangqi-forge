import { useMemo, useCallback } from 'react';
import type { ParsedPgn } from '../pgn-parser/types';
import type { GameMode } from '../game-mode/types';
import type { AiGameResult } from './types';
import { exportXiangqiPgn, downloadPgnFile } from './pgn-export';

export interface UsePgnExportOptions {
  readonly parsedPgn: ParsedPgn;
  readonly currentPly: number;
  readonly gameMode: GameMode;
  readonly aiGameResult: AiGameResult | null;
}

export interface PgnExportSession {
  readonly currentPgnText: string;
  readonly handleDownloadPgn: () => void;
}

/**
 * Custom hook providing formatted PGN export text and direct PGN file download functionality.
 */
export function usePgnExport(options: UsePgnExportOptions): PgnExportSession {
  const { parsedPgn, currentPly, gameMode, aiGameResult } = options;

  const currentPgnText = useMemo(() => {
    const pgnMoves = parsedPgn.mainLine.slice(0, currentPly).map((n) => n.move);
    const resultStr = aiGameResult
      ? aiGameResult.resultScore
      : (parsedPgn.metadata.result as '1-0' | '0-1' | '1/2-1/2' | '*');
    const termination = aiGameResult ? aiGameResult.details : undefined;

    const eventName =
      gameMode === 'pve'
        ? 'Partie vs Fairy-Stockfish'
        : gameMode === 'pvp'
        ? 'Partie Locale (PvP)'
        : gameMode === 'ai_vs_ai'
        ? 'Simulation IA vs IA'
        : parsedPgn.metadata.event;

    return exportXiangqiPgn({
      event: eventName,
      site: 'Xiangqi Forge',
      date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      round: '1',
      redPlayer: parsedPgn.metadata.red,
      blackPlayer: parsedPgn.metadata.black,
      redElo: parsedPgn.metadata.redElo,
      blackElo: parsedPgn.metadata.blackElo,
      result: resultStr,
      termination,
      initialFen: parsedPgn.initialFen,
      moves: pgnMoves,
      annotatedNodes: parsedPgn.mainLine.slice(0, currentPly),
      notationType: 'wxf',
    });
  }, [parsedPgn, currentPly, gameMode, aiGameResult]);

  const handleDownloadPgn = useCallback(() => {
    const filename = `partie_xiangqi_${gameMode}_${new Date().toISOString().slice(0, 10)}.pgn`;
    downloadPgnFile(filename, currentPgnText);
  }, [gameMode, currentPgnText]);

  return {
    currentPgnText,
    handleDownloadPgn,
  };
}
