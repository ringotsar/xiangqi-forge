/**
 * Shared class strings of the mobile board action bar (PMB-07 tokenization).
 *
 * @remarks
 * The legacy branches of `MobileBoardActionBar` and the extracted solo
 * buttons share these token-based classes; the humanVsBot branch itself renders
 * `Button shape="compact"` primitives and only borrows the label-hiding
 * helper. Tokens flip light/dark through the CSS variables, so no `dark:`
 * variants are needed.
 *
 * @packageDocumentation
 */

/** Base of every labeled bar button: 44 px targets, icon-over-label column. */
export const ACTION_BTN_BASE =
  'min-h-11 min-w-11 flex-1 px-1.5 py-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold leading-none transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

export const ACTION_BTN_NEUTRAL = `${ACTION_BTN_BASE} bg-surface-card border-border-warm text-text-secondary hover:bg-surface-card-hover active:bg-surface-card-muted`;

export const ACTION_BTN_DANGER = `${ACTION_BTN_BASE} bg-surface-danger border-border-danger text-text-danger hover:bg-surface-danger-hover`;

export const ACTION_BTN_PRIMARY = `${ACTION_BTN_BASE} bg-brand-cinnabar border-brand-cinnabar text-white shadow-xs hover:bg-brand-cinnabar-end`;

export const ICON_BTN_NEUTRAL =
  'min-h-11 min-w-11 flex-1 rounded-xl border bg-surface-card border-border-warm text-text-secondary hover:bg-surface-card-hover active:bg-surface-card-muted flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

/** Icon button without a width floor, for the seven-wide analysis row at 320 px. */
export const ICON_BTN_FLUID =
  'min-h-11 min-w-0 flex-1 rounded-xl border bg-surface-card border-border-warm text-text-secondary hover:bg-surface-card-hover active:bg-surface-card-muted flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

/** Labeled buttons drop their text under 400 px (icon-only, aria-label carries the name). */
export const LABEL_SMALL_HIDDEN = 'max-[399px]:hidden';
