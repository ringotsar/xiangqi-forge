/**
 * Listener registries of the engine facade.
 *
 * @remarks
 * `engine-service.ts` owns these registries and decides when to notify; this
 * module holds the subscriptions. Replay at subscription keeps late listeners
 * consistent with listeners that arrived earlier, and notification stays
 * synchronous, exactly as when the facade iterated the sets itself.
 *
 * @packageDocumentation
 */
import type { EngineEvaluation, EngineSettings, EngineStatus } from '@xiangqi-forge/core/engine';

type Unsubscribe = () => void;

export type EvaluationListener = (evalResult: EngineEvaluation) => void;
export type StatusListener = (status: EngineStatus, error?: string) => void;
export type SettingsListener = (settings: EngineSettings) => void;
export type BestMoveListener = (bestMove: string, ponderMove?: string) => void;
export type FallbackListener = (isFallback: boolean) => void;

/** One typed set of listeners. */
export class ListenerRegistry<TArgs extends unknown[]> {
  private readonly listeners = new Set<(...args: TArgs) => void>();

  /**
   * Subscribes `listener` and returns its unsubscriber.
   *
   * @param replay When given, these values are forwarded to the listener right
   * away, before any later notification.
   */
  subscribe(listener: (...args: TArgs) => void, replay?: TArgs): Unsubscribe {
    this.listeners.add(listener);
    if (replay) listener(...replay);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Calls every listener with `args`. */
  notify(...args: TArgs): void {
    for (const listener of this.listeners) {
      listener(...args);
    }
  }

  /**
   * Calls every listener with `args`, containing their errors.
   *
   * @param context Listener name used in the error message.
   */
  notifyContained(context: string, ...args: TArgs): void {
    for (const listener of this.listeners) {
      try {
        listener(...args);
      } catch (err) {
        console.error(`Error in ${context} listener:`, err);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** The five registries the engine facade notifies. */
export interface EngineListenerRegistries {
  eval: ListenerRegistry<[EngineEvaluation]>;
  status: ListenerRegistry<[EngineStatus, string?]>;
  settings: ListenerRegistry<[EngineSettings]>;
  bestMove: ListenerRegistry<[string, string?]>;
  fallback: ListenerRegistry<[boolean]>;
}

/** Creates the registries, each with its exact listener signature. */
export function createEngineListenerRegistries(): EngineListenerRegistries {
  return {
    eval: new ListenerRegistry<[EngineEvaluation]>(),
    status: new ListenerRegistry<[EngineStatus, string?]>(),
    settings: new ListenerRegistry<[EngineSettings]>(),
    bestMove: new ListenerRegistry<[string, string?]>(),
    fallback: new ListenerRegistry<[boolean]>(),
  };
}
