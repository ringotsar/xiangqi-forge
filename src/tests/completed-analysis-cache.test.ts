/**
 * Tests the completed-analysis cache: admission, eviction at capacity, and
 * clearing. This memory keeps `EngineService.evaluate` from searching again a
 * position whose analysis already ran to its own limit.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import {
  CompletedAnalysisCache,
  COMPLETED_ANALYSIS_CAPACITY,
} from '../modules/engine/completed-analysis-cache';
import type { EngineEvaluation } from '@xiangqi-forge/core/engine';

function makeEvaluation(fen: string): EngineEvaluation {
  return {
    fen,
    depth: 12,
    seldepth: 16,
    score: { type: 'cp', value: 30, scoreRed: 0.3, formatted: '+0.30' },
    nps: 1000,
    nodes: 5000,
    timeMs: 120,
    pvUci: ['a0a1'],
    pvMoves: [],
    isSearching: false,
  };
}

describe('CompletedAnalysisCache', () => {
  it('remembers and returns a completed analysis by FEN', () => {
    const cache = new CompletedAnalysisCache();
    const evaluation = makeEvaluation('fen-1');

    cache.remember(evaluation);

    expect(cache.get('fen-1')).toBe(evaluation);
    expect(cache.get('fen-2')).toBeUndefined();
  });

  it('keeps the latest evaluation of a position', () => {
    const cache = new CompletedAnalysisCache();
    const first = makeEvaluation('fen-1');
    const second = makeEvaluation('fen-1');

    cache.remember(first);
    cache.remember(second);

    expect(cache.get('fen-1')).toBe(second);
  });

  it('drops the oldest entry when the capacity is reached', () => {
    const cache = new CompletedAnalysisCache();
    for (let i = 0; i < COMPLETED_ANALYSIS_CAPACITY; i++) {
      cache.remember(makeEvaluation(`fen-${i}`));
    }
    const overflow = makeEvaluation('fen-overflow');

    cache.remember(overflow);

    expect(cache.get('fen-0')).toBeUndefined();
    expect(cache.get('fen-1')).toBeDefined();
    expect(cache.get('fen-overflow')).toBe(overflow);
  });

  it('keeps a refreshed entry at its place instead of evicting', () => {
    const cache = new CompletedAnalysisCache();
    cache.remember(makeEvaluation('fen-0'));
    for (let i = 1; i < COMPLETED_ANALYSIS_CAPACITY; i++) {
      cache.remember(makeEvaluation(`fen-${i}`));
    }

    // fen-0 was refreshed while the cache is full: nothing is evicted for it.
    cache.remember(makeEvaluation('fen-0'));

    expect(cache.get('fen-0')).toBeDefined();
    expect(cache.get('fen-1')).toBeDefined();
    expect(cache.get(`fen-${COMPLETED_ANALYSIS_CAPACITY - 1}`)).toBeDefined();
  });

  it('forgets everything when cleared', () => {
    const cache = new CompletedAnalysisCache();
    cache.remember(makeEvaluation('fen-1'));

    cache.clear();

    expect(cache.get('fen-1')).toBeUndefined();
  });
});
