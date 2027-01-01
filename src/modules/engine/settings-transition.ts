/**
 * Settings updates and their transition to the engine the new settings name.
 *
 * @remarks
 * Extracted from `EngineService` (issue #347, lot 8). The facade keeps the
 * settings field, listeners and worker pool, and passes its live state
 * through {@link SettingsTransitionHost}; the update/transition rules —
 * persistence, completed-analysis invalidation, target resolution, switch or
 * cloud stop, re-analysis — stay in one place here. The UCI options push
 * (`applyEngineUciOptions`) lives here too because a transition that keeps
 * the same target ends by re-applying them.
 *
 * @packageDocumentation
 */
import {
  normalizeEngineSettings,
  type EngineSettings,
  type EngineStatus,
} from '@xiangqi-forge/core/engine';
import type { LocalWorkerProvider, LocalEngineType } from './providers/local-worker-provider';
import { resetEngineSettings, saveEngineSettings } from './settings-storage';
import { resolveLocalEngineTarget } from './local-engine-target';
import { buildUciOptionCommands } from './uci-commands';

/** Live facade state the settings transition functions read and drive. */
export interface SettingsTransitionHost {
  localWorkers: LocalWorkerProvider;
  getSettings(): EngineSettings;
  /** Adopts already-normalized settings as the facade's current ones. */
  setSettings(settings: EngineSettings): void;
  hasWorker(): boolean;
  getUseFallback(): boolean;
  sendCommand(command: string): void;
  stop(): void;
  setStatus(status: EngineStatus): void;
  startSwitch(target: LocalEngineType): number;
  applyUciOptions(): void;
  notifySettings(): void;
  getCurrentFen(): string | null;
  evaluate(fen: string): void;
  clearCompletedAnalyses(): void;
}

/**
 * Applies the current settings to the active worker via UCI commands.
 *
 * @remarks
 * Does nothing without a worker, in fallback mode, or while the active
 * engine is not ready to receive options.
 */
export function applyEngineUciOptions(host: SettingsTransitionHost): void {
  if (!host.hasWorker() || host.getUseFallback()) return;
  const activeEngine = host.localWorkers.activeEngine;
  if (!activeEngine || !host.localWorkers.canApplyOptions(activeEngine)) return;

  for (const command of buildUciOptionCommands(host.getSettings())) {
    host.sendCommand(command);
  }
}

/**
 * Updates engine settings, saves them to LocalStorage, and transitions.
 *
 * @remarks
 * A bare `model` carries its engine mode with it, exactly as before this
 * extraction; analyses completed under the previous settings are forgotten.
 */
export function updateEngineSettings(
  host: SettingsTransitionHost,
  partial: Partial<EngineSettings>,
): EngineSettings {
  const nextEngineMode =
    partial.engineMode ??
    (partial.model
      ? partial.model === 'stockfish-classic-hce'
        ? 'fairy-stockfish-hce'
        : 'fairy-stockfish-nnue'
      : host.getSettings().engineMode);

  const next = normalizeEngineSettings({
    ...host.getSettings(),
    ...partial,
    engineMode: nextEngineMode,
  });
  host.setSettings(next);
  saveEngineSettings(next);
  // Analyses completed so far answer to the previous settings.
  host.clearCompletedAnalyses();
  applySettingsTransition(host);
  return host.getSettings();
}

/**
 * Resets all settings to their default values and transitions to them.
 */
export function resetEngineSettingsToDefaults(host: SettingsTransitionHost): EngineSettings {
  const defaults = resetEngineSettings();
  host.setSettings(defaults);
  saveEngineSettings(defaults);
  host.clearCompletedAnalyses();
  applySettingsTransition(host);
  return host.getSettings();
}

/**
 * Starts serving with the engine the current settings name: switches target,
 * notifies listeners, and re-analyses the tracked position.
 */
function applySettingsTransition(host: SettingsTransitionHost): void {
  const settings = host.getSettings();
  const nextTarget = resolveLocalEngineTarget(settings.engineMode, settings.model);

  if (nextTarget === null) {
    // Switching to Cloud provider (ChessDB or Custom API): pause any local engine calculation
    host.stop();
    host.localWorkers.deactivate();
    host.setStatus('ready');
  } else if (host.localWorkers.activeEngine !== nextTarget || !host.localWorkers.has(nextTarget)) {
    void host.startSwitch(nextTarget);
  } else {
    host.applyUciOptions();
  }

  host.notifySettings();

  // Re-evaluate current position if engine is active
  const currentFen = host.getCurrentFen();
  if (currentFen) {
    host.evaluate(currentFen);
  }
}
