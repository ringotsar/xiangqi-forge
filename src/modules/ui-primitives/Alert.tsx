/**
 * Accessible alert primitive (`comp-alerte`): pairs an `aria-hidden` icon with
 * text (never colour alone) and maps `tone` to the appropriate ARIA live role
 * (`role="alert"` for `'error'`, `role="status"` for `'info'` and `'success'`).
 *
 * @packageDocumentation
 */
import React from 'react';

/** Semantic tone of an {@link Alert}. */
export type AlertTone = 'error' | 'info' | 'success';

/** Props accepted by {@link Alert}. */
export interface AlertProps {
  /** Semantic tone; determines styling, icon, and ARIA role. Defaults to `'error'`. */
  readonly tone?: AlertTone;
  /** Message content. */
  readonly children: React.ReactNode;
  /** Optional `data-testid`. */
  readonly testId?: string;
  /** Optional extra class names. */
  readonly className?: string;
}

const TONE_CLASSES: Readonly<Record<AlertTone, string>> = {
  error:
    'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/70',
  info:
    'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700',
  success:
    'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/70',
};

const TONE_ICONS: Readonly<Record<AlertTone, string>> = {
  error: '!',
  info: 'i',
  success: '✓',
};

/**
 * Inline status/error banner with icon + text.
 */
export const Alert: React.FC<AlertProps> = ({
  tone = 'error',
  children,
  testId,
  className = '',
}) => {
  const role = tone === 'error' ? 'alert' : 'status';

  return (
    <div
      role={role}
      data-testid={testId}
      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold"
      >
        {TONE_ICONS[tone]}
      </span>
      <span className="min-w-0">{children}</span>
    </div>
  );
};
