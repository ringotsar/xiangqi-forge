/**
 * Coordinates safe engine-build switches for the analysis service.
 *
 * @remarks
 * A switch stops the running search, loads the new worker, and only then
 * retires the previous one so the application always keeps an engine able to
 * answer. The controller owns the observable switch state exposed to the UI.
 *
 * @packageDocumentation
 */
import type { LocalEngineType, LocalInitPhase } from './providers/local-worker-provider';
import type { LocalWorkerProvider } from './providers/local-worker-provider';

/**
 * Progress of an engine switch, as published to the settings dialog.
 *
 * @remarks
 * `phase` is the observable step of the new worker (`null` while the previous one
 * is being asked to stop); `settled` is false while the switch may still be
 * cancelled, and `failed` tells that the previous engine kept the hand.
 */
export interface EngineSwitchState {
  /** Identifies one switch; a stale id belongs to a cancelled or replaced switch. */
  readonly id: number;
  readonly phase: LocalInitPhase | null;
  readonly settled: boolean;
  readonly failed: boolean;
}

export type SwitchListener = (state: EngineSwitchState | null) => void;

interface EngineSwitchDeps {
  readonly localWorkers: LocalWorkerProvider;
  readonly stop: () => void;
  readonly setFallback: (value: boolean) => void;
  readonly setStatusReady: () => void;
  readonly applyUciOptions: () => void;
}

/** Manages engine build switches while keeping a serving engine available. */
export class EngineSwitchController {
  private switch: EngineSwitchState | null = null;
  private switchFrom: LocalEngineType | null = null;
  private readonly listeners: Set<SwitchListener> = new Set();
  private nextId = 0;

  constructor(private readonly deps: EngineSwitchDeps) {}

  public onChange(listener: SwitchListener): () => void {
    this.listeners.add(listener);
    listener(this.switch);
    return () => this.listeners.delete(listener);
  }

  public getState(): EngineSwitchState | null {
    return this.switch;
  }

  public handleInitPhase(engine: LocalEngineType, phase: LocalInitPhase | null): void {
    if (!this.switch || this.deps.localWorkers.activeEngine !== engine) return;
    this.publish({ ...this.switch, phase });
  }

  /**
   * Starts a switch, stopping the running search first.
   *
   * @returns The switch id, which {@link EngineSwitchController.cancel} and the
   * progress listeners use.
   */
  public start(target: LocalEngineType): number {
    const id = ++this.nextId;
    this.publish({ id, phase: null, settled: false, failed: false });
    this.deps.stop();
    void this.switchTo(target, id);
    return id;
  }

  /**
   * Abandons the switch in progress: the previous engine keeps serving.
   *
   * @returns Whether a switch was abandoned.
   */
  public cancel(): boolean {
    const current = this.switch;
    if (!current || current.settled) return false;

    const target = this.deps.localWorkers.activeEngine;
    this.publish({ ...current, settled: true });
    if (!target) return true;

    const previous = this.switchFrom;
    if (previous && this.deps.localWorkers.has(previous)) {
      this.deps.localWorkers.select(previous);
      this.deps.localWorkers.evictWhenIdle(target);
    }
    return true;
  }

  private publish(state: EngineSwitchState | null): void {
    this.switch = state;
    for (const listener of this.listeners) listener(state);
  }

  private async switchTo(target: LocalEngineType, id: number): Promise<boolean> {
    const previous = this.deps.localWorkers.activeEngine;
    this.switchFrom = previous;
    this.deps.localWorkers.select(target);

    const ready = await this.deps.localWorkers.waitUntilReady();
    if (this.switch?.id !== id || this.switch.settled) return false;

    if (!ready) {
      if (this.deps.localWorkers.activeEngine === target) this.deps.localWorkers.deactivate();
      if (previous) this.deps.localWorkers.select(previous);
      this.publish({ id, phase: null, settled: true, failed: true });
      this.deps.setFallback(true);
      this.deps.setStatusReady();
      return false;
    }

    this.deps.applyUciOptions();
    this.deps.localWorkers.evictOtherThan(target);
    this.publish(null);
    this.deps.setStatusReady();
    return true;
  }
}
