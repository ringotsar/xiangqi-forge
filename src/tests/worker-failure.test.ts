/**
 * Tests the engine worker failure recovery: conditional retry of the owned
 * position, fallback activation, and protection of a healthy replacement
 * engine after a switch.
 *
 * @packageDocumentation
 */
import { describe, expect, it, vi } from 'bun:test';
import type {
  LocalEngineType,
  LocalWorkerProvider,
} from '../modules/engine/providers/local-worker-provider';
import type { UciSearchTracker } from '../modules/engine/uci-search-tracker';
import {
  handleEngineWorkerFailure,
  type WorkerFailureHost,
} from '../modules/engine/worker-failure';

const ENGINE: LocalEngineType = 'fairy-stockfish-hce';
const FEN = 'fen-position-a';
const OTHER_FEN = 'fen-position-b';

interface FakeHostState {
  activeEngine: LocalEngineType | null;
  currentFen: string | null;
  requestId: number;
  analysis: { fen: string; interrupted: boolean } | null;
  onNotifyStatus?: () => void;
}

function makeHost(state: FakeHostState) {
  const clearSource = vi.fn();
  const setFallback = vi.fn();
  const setStatus = vi.fn((_status: string) => {
    state.onNotifyStatus?.();
  });
  const evaluate = vi.fn();

  const host: WorkerFailureHost = {
    localWorkers: { activeEngine: state.activeEngine } as unknown as LocalWorkerProvider,
    uciTracker: { clearSource } as unknown as UciSearchTracker,
    getEvaluationRequestId: () => state.requestId,
    getCurrentFen: () => state.currentFen,
    getAnalysisInFlight: () => state.analysis,
    setFallback,
    setStatus,
    evaluate,
  };
  return { host, clearSource, setFallback, setStatus, evaluate };
}

function baseState(overrides: Partial<FakeHostState> = {}): FakeHostState {
  return {
    activeEngine: ENGINE,
    currentFen: FEN,
    requestId: 7,
    analysis: { fen: FEN, interrupted: false },
    ...overrides,
  };
}

describe('handleEngineWorkerFailure', () => {
  it('retries the owned position when the failed search still matches the current request', () => {
    const fake = makeHost(baseState());

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.clearSource).toHaveBeenCalledWith(ENGINE);
    expect(fake.setFallback).toHaveBeenCalledWith(true);
    expect(fake.setStatus).toHaveBeenCalledWith('ready');
    expect(fake.evaluate).toHaveBeenCalledTimes(1);
    expect(fake.evaluate).toHaveBeenCalledWith(FEN);
  });

  it('does not retry when the failed search was superseded', () => {
    const fake = makeHost(baseState());

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: true });

    expect(fake.setFallback).toHaveBeenCalledWith(true);
    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry when there is no failed search to resume', () => {
    const fake = makeHost(baseState());

    handleEngineWorkerFailure(fake.host, ENGINE, null);

    expect(fake.setFallback).toHaveBeenCalledWith(true);
    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry when the in-flight analysis describes another position', () => {
    const fake = makeHost(baseState({ analysis: { fen: OTHER_FEN, interrupted: false } }));

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry an interrupted analysis', () => {
    const fake = makeHost(baseState({ analysis: { fen: FEN, interrupted: true } }));

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry after an engine switch replaced the failed worker', () => {
    const fake = makeHost(baseState({ activeEngine: 'fairy-stockfish-nnue' }));

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.clearSource).toHaveBeenCalledWith(ENGINE);
    expect(fake.setFallback).not.toHaveBeenCalled();
    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry when listeners move to another position during notification', () => {
    const state = baseState({
      onNotifyStatus: () => {
        state.currentFen = OTHER_FEN;
      },
    });
    const fake = makeHost(state);

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.evaluate).not.toHaveBeenCalled();
  });

  it('does not retry when a newer request superseded this one during notification', () => {
    const state = baseState({
      onNotifyStatus: () => {
        state.requestId += 1;
      },
    });
    const fake = makeHost(state);

    handleEngineWorkerFailure(fake.host, ENGINE, { superseded: false });

    expect(fake.evaluate).not.toHaveBeenCalled();
  });
});
