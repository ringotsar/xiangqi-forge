/**
 * Styled `<textarea>` primitive (`comp-champ`) with uniform border and
 * `focus-visible` outline.
 *
 * @packageDocumentation
 */
import React from 'react';
import { FOCUS_OUTLINE_CLASS } from './focus-outline';

/** Props accepted by {@link Textarea}. */
export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const BASE_TEXTAREA_CLASS = `w-full min-h-24 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors ${FOCUS_OUTLINE_CLASS} disabled:opacity-50 disabled:cursor-not-allowed`;

/** Design-system textarea. */
export const Textarea: React.FC<TextareaProps> = ({ className = '', ...rest }) => (
  <textarea className={`${BASE_TEXTAREA_CLASS} ${className}`.trim()} {...rest} />
);
