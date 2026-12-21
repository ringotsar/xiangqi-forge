/**
 * Shows the waiting window of an engine switch while the new binary loads.
 *
 * @remarks
 * The settings were already saved when this window appears; only the loading
 * of the new binary is left. The window is unclosable for its first seconds:
 * too short a window to read, and too easy to dismiss by accident right after
 * validating.
 *
 * @packageDocumentation
 */
import React, { useState, useEffect } from 'react';
import type { EngineSwitchState } from '../engine/engine-service';
import { useI18n } from '../i18n';
import { ModalShell } from '@xiangqi-forge/ui';

/** How long the waiting window stays unclosable, in milliseconds. */
export const ENGINE_SWITCH_CANCEL_DELAY_MS = 3000;

interface EngineSwitchWaitingWindowProps {
  isOpen: boolean;
  /** Closes the dialog; ignored while the window is still locked. */
  onClose: () => void;
  /** Switch of engine in progress. */
  engineSwitch: EngineSwitchState;
  /** Abandons the switch in progress; the previous engine keeps serving. */
  onCancelSwitch?: (() => void) | undefined;
}

/** Replaces the settings form while an engine switch is loading. */
export const EngineSwitchWaitingWindow: React.FC<EngineSwitchWaitingWindowProps> = ({
  isOpen,
  onClose,
  engineSwitch,
  onCancelSwitch,
}) => {
  const { translations } = useI18n();
  const m = translations.engineModal;

  const [switchMayClose, setSwitchMayClose] = useState(false);
  const [switchSecondsLeft, setSwitchSecondsLeft] = useState(
    Math.ceil(ENGINE_SWITCH_CANCEL_DELAY_MS / 1000),
  );

  const switchId = engineSwitch.id;
  useEffect(() => {
    setSwitchMayClose(false);
    setSwitchSecondsLeft(Math.ceil(ENGINE_SWITCH_CANCEL_DELAY_MS / 1000));
    const unlock = setTimeout(() => setSwitchMayClose(true), ENGINE_SWITCH_CANCEL_DELAY_MS);
    // The countdown is the time left until the unlock, not a counter of ticks:
    // a tick that fires late must not make the button appear late.
    const tick = setInterval(() => {
      setSwitchSecondsLeft((left) => Math.max(0, left - 1));
    }, 1000);
    return () => {
      clearTimeout(unlock);
      clearInterval(tick);
    };
  }, [switchId]);

  const stepLabel = engineSwitch.failed
    ? m.switch.failed
    : engineSwitch.phase === 'negotiating'
      ? m.switch.negotiating
      : engineSwitch.phase === 'applying'
        ? m.switch.applying
        : m.switch.preparing;
  const closeLabel = switchMayClose
    ? m.switch.closeNow
    : m.switch.closeIn.replace('{seconds}', String(switchSecondsLeft));

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {
        if (switchMayClose) onClose();
      }}
      testId="engine-settings-dialog"
      labelledBy="engine-switch-title"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl"
    >
      <h2
        id="engine-switch-title"
        className="text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        {m.switch.title}
      </h2>
      <p
        className="mt-3 text-sm text-slate-600 dark:text-slate-300"
        data-testid="engine-switch-step"
        aria-live="polite"
      >
        {stepLabel}
      </p>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          data-testid="engine-switch-close"
          disabled={!switchMayClose}
          onClick={() => {
            // Closing abandons the switch: the engine that serves keeps serving.
            onCancelSwitch?.();
            onClose();
          }}
          className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {closeLabel}
        </button>
      </div>
    </ModalShell>
  );
};
