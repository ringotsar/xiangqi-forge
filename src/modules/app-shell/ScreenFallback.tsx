/**
 * Draws the wait of a screen that has not been fetched yet.
 *
 * @remarks
 * The board-workspace screens are requested on demand, so the first visit to one of
 * them has to draw something while its code travels. The stand-in carries no text on
 * purpose: a localised sentence would need a new key in the eight dictionaries for a
 * frame that lasts a fraction of a second, and a sentence in the wrong language would
 * be worse than none. It keeps the shell's background so the theme does not flash.
 *
 * @packageDocumentation
 */
import React from 'react';

/** Neutral, language-free stand-in for a screen still being fetched. */
export const ScreenFallback: React.FC = () => (
  <div
    data-testid="screen-loading"
    aria-busy="true"
    className="app-shell bg-slate-50 dark:bg-slate-950 flex flex-1 items-center justify-center"
  >
    <span
      aria-hidden="true"
      className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-red-600 dark:border-slate-700 dark:border-t-red-500"
    />
  </div>
);

export default ScreenFallback;
