/**
 * Renders the selection indicator for an analysis-engine choice.
 *
 * @remarks
 * Its space stays reserved when the choice is inactive.
 *
 * @packageDocumentation
 */
import { Check } from 'lucide-react';

const colors = {
  emerald: 'text-emerald-600 dark:text-emerald-400',
  purple: 'text-purple-600 dark:text-purple-400',
  sky: 'text-sky-600 dark:text-sky-400',
  indigo: 'text-indigo-600 dark:text-indigo-400',
} as const;

/** Keeps the engine choice title in place when its indicator changes. */
export function engineChoiceCheck(selected: boolean, color: keyof typeof colors) {
  return (
    <Check
      aria-hidden="true"
      className={`w-3.5 h-3.5 shrink-0 ${colors[color]} ${selected ? '' : 'invisible'}`}
    />
  );
}
