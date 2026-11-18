/**
 * Owns ChessDB's safe GET request, response decoding and abort lifecycle.
 * Unknown positions and request failures are reported to the coordinator for local
 * fallback; completed responses yield typed progressive MultiPV evaluations.
 *
 * @packageDocumentation
 */
import { buildSafeChessDbUrl, SAFE_CHESSDB_URL_REGEX, SAFE_FEN_REGEX } from '../safe-url';
import type { EngineEvaluation } from '../types';
import {
  ensureProviderActive,
  type AnalysisOptions,
  type AnalysisProvider,
} from './analysis-provider';
import { parseChessDbResponse } from './chess-db-response';
import { ProviderEvaluation } from './provider-evaluation';

export class ChessDbProvider implements AnalysisProvider {
  public readonly name = 'chessdb';
  private abortController: AbortController | null = null;

  public cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  public async evaluate(fen: string, opts: AnalysisOptions): Promise<EngineEvaluation> {
    this.cancel();
    const trimmedFen = fen.trim();
    if (!trimmedFen || trimmedFen.length > 200 || !SAFE_FEN_REGEX.test(trimmedFen)) {
      console.warn('[Xiangqi Forge Engine] Blocked unsafe or malformed FEN for ChessDB:', fen);
      throw new Error('Unsafe ChessDB FEN');
    }

    const rawEndpoint = opts.settings.chessDbEndpointUrl || 'https://www.chessdb.cn/chessdb.php';
    const safeUrl = buildSafeChessDbUrl(rawEndpoint, trimmedFen);

    // Keep the strict allowlist and pattern at the network sink (tssecurity:S8476).
    if (!safeUrl || !SAFE_CHESSDB_URL_REGEX.test(safeUrl)) {
      console.warn(
        '[Xiangqi Forge Engine] Blocked unsafe or malformed ChessDB URL request:',
        rawEndpoint,
      );
      throw new Error('Unsafe ChessDB URL');
    }

    const controller = new AbortController();
    this.abortController = controller;
    try {
      const res = await fetch(safeUrl, { method: 'GET', signal: controller.signal });
      ensureProviderActive(controller.signal);
      if (!res.ok) throw new Error(`ChessDB HTTP ${res.status}`);

      const text = await res.text();
      ensureProviderActive(controller.signal); // fetch/text can settle even after abort
      const parsed = parseChessDbResponse(text);
      if (parsed.status !== 'ok' || parsed.moves.length === 0) {
        throw new Error('Unknown ChessDB position');
      }

      const evaluation = new ProviderEvaluation(fen, opts);
      const maxLines = Math.min(opts.settings.multiPv, parsed.moves.length);
      for (let i = 0; i < maxLines; i++) {
        const move = parsed.moves[i];
        if (move) {
          evaluation.addInfo(
            `info depth ${move.depth} multipv ${i + 1} score cp ${move.scoreCp} pv ${move.uci}`,
          );
          ensureProviderActive(controller.signal);
        }
      }
      const result = evaluation.finish(parsed.bestMove ? `bestmove ${parsed.bestMove}` : undefined);
      ensureProviderActive(controller.signal);
      return result;
    } finally {
      if (this.abortController === controller) this.abortController = null;
    }
  }
}
