/**
 * Styled `<input>` primitive (`comp-champ`) with uniform height, border, and
 * `focus-visible` ring.
 *
 * @packageDocumentation
 */
import React from 'react';

/** Props accepted by {@link Input}. */
export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const BASE_CONTROL_CLASS =
  'w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed';

/** Design-system text input. */
export const Input: React.FC<InputProps> = ({ className = '', ...rest }) => (
  <input className={`${BASE_CONTROL_CLASS} ${className}`.trim()} {...rest} />
);
