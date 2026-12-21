/**
 * Shared Tailwind `focus-visible` outline utility classes matching charter §3.6
 * (`2 px` solid `var(--color-focus-ring)`, `2 px` offset) across both light
 * and dark themes.
 *
 * @packageDocumentation
 */

/** Standard Option B keyboard focus outline class for interactive controls. */
export const FOCUS_OUTLINE_CLASS =
  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring';
