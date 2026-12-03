/**
 * Styled `<select>` primitive (`comp-champ` / `comp-liste`) with uniform height,
 * border, and `focus-visible` outline.
 *
 * @packageDocumentation
 */
import React from 'react';
import { FOCUS_OUTLINE_CLASS } from './focus-outline';

/** Props accepted by {@link Select}. */
export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const BASE_SELECT_CLASS = `w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 transition-colors ${FOCUS_OUTLINE_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`;

/** Design-system native select. */
export const Select: React.FC<SelectProps> = ({ className = '', children, ...rest }) => (
  <select className={`${BASE_SELECT_CLASS} ${className}`.trim()} {...rest}>
    {children}
  </select>
);
