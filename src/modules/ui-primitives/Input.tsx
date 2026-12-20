/**
 * Styled `<input>` primitive (`comp-champ`) with uniform height, border, and
 * `focus-visible` outline.
 *
 * @packageDocumentation
 */
import React from 'react';
import { FOCUS_OUTLINE_CLASS } from './focus-outline';

/** Props accepted by {@link Input}. */
export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const BASE_CONTROL_CLASS = `w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors ${FOCUS_OUTLINE_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`;

/** Design-system text input. */
export const Input: React.FC<InputProps> = ({ className = '', ...rest }) => (
  <input className={`${BASE_CONTROL_CLASS} ${className}`.trim()} {...rest} />
);
