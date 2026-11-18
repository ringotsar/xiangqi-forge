/**
 * Owns the Custom API's safe POST request, Zod response schema and abort lifecycle.
 * Invalid schemas remain non-results (not network failures); the coordinator decides
 * whether to fall back for an actual request failure.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import { buildSafeRemoteEvaluateUrl, SAFE_REMOTE_EVALUATE_URL_REGEX } from '../safe-url';
import type { EngineEvaluation } from '../types';
import {
  ensureProviderActive,
  NoProviderEvaluationError,
  type AnalysisOptions,
  type AnalysisProvider,
} from './analysis-provider';
import { ProviderEvaluation } from './provider-evaluation';

const RemoteEvaluationResponseSchema = z.object({
  infoLines: z.array(z.string()).optional(),
  bestmove: z.string().optional(),
});

export class RemoteApiProvider implements AnalysisProvider {
  public readonly name = 'custom-api';
  private abortController: AbortController | null = null;

  public cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  public async evaluate(fen: string, opts: AnalysisOptions): Promise<EngineEvaluation> {
    this.cancel();
    const rawEndpoint =
      opts.settings.remoteEndpointUrl || 'https://api.xiangqi-forge.app/engine/v1';
    const safeUrl = buildSafeRemoteEvaluateUrl(rawEndpoint);

    // Keep the strict scheme/path pattern at the network sink (tssecurity:S8476).
    if (!safeUrl || !SAFE_REMOTE_EVALUATE_URL_REGEX.test(safeUrl)) {
      console.warn(
        '[Xiangqi Forge Engine] Blocked unsafe or malformed remote evaluate URL request:',
        rawEndpoint,
      );
      throw new Error('Unsafe remote evaluate URL');
    }

    const controller = new AbortController();
    this.abortController = controller;
    try {
      const res = await fetch(safeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fen,
          depth: opts.depth > 0 ? opts.depth : 26,
          movetime: opts.timeLimitMs > 0 ? opts.timeLimitMs : undefined,
          multiPv: opts.settings.multiPv,
          model: opts.settings.model,
          threads: opts.settings.threads,
        }),
        signal: controller.signal,
      });
      ensureProviderActive(controller.signal);
      if (!res.ok) throw new Error(`Remote engine HTTP ${res.status}`);

      const rawJson: unknown = await res.json();
      ensureProviderActive(controller.signal); // fetch/json can settle even after abort
      const parsed = RemoteEvaluationResponseSchema.safeParse(rawJson);
      if (!parsed.success) throw new NoProviderEvaluationError();

      const evaluation = new ProviderEvaluation(fen, opts);
      for (const line of parsed.data.infoLines ?? []) {
        evaluation.addInfo(line);
        ensureProviderActive(controller.signal);
      }
      const result = evaluation.finish(
        parsed.data.bestmove ? `bestmove ${parsed.data.bestmove}` : undefined,
      );
      ensureProviderActive(controller.signal);
      return result;
    } finally {
      if (this.abortController === controller) this.abortController = null;
    }
  }
}
