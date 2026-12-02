/**
 * Accessible toggle switch primitive (`comp-interrupteur`): `role="switch"`,
 * `aria-checked`, 44×44 px minimum touch target, and `prefers-reduced-motion` support.
 *
 * @packageDocumentation
 */
import React, { useId } from 'react';

/** Props accepted by {@link Switch}. */
export interface SwitchProps {
  /** Whether the switch is currently on. */
  readonly checked: boolean;
  /** Called with the next boolean state when toggled. */
  readonly onCheckedChange: (checked: boolean) => void;
  /** Visible label text (or accessible label when `hideLabel` is true). */
  readonly label: string;
  /** Optional secondary description rendered below the label. */
  readonly description?: string;
  /** Disables interaction when true. */
  readonly disabled?: boolean;
  /** Optional `data-testid` forwarded to the `<button role="switch">`. */
  readonly testId?: string;
  /** Optional extra class names for the outer row. */
  readonly className?: string;
}

/**
 * Toggle switch with a contrasting track, sliding thumb, and uniform
 * `focus-visible` ring.
 */
export const Switch: React.FC<SwitchProps> = ({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  testId,
  className = '',
}) => {
  const labelId = useId();
  const descId = useId();

  return (
    <div className={`flex items-center justify-between gap-3 min-h-11 ${className}`.trim()}>
      <div className="min-w-0">
        <span
          id={labelId}
          className="block text-sm font-medium text-slate-800 dark:text-slate-100"
        >
          {label}
        </span>
        {description && (
          <span id={descId} className="block text-xs text-slate-500 dark:text-slate-400">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        data-testid={testId}
        onClick={() => onCheckedChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed ${
          checked ? 'bg-red-600 dark:bg-red-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
};
