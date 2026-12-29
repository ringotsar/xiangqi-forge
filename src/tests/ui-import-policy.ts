/**
 * Single source of truth for the `@xiangqi-forge/ui` leaf import policy,
 * shared by the module-boundary and component-library guards: the two
 * tests must never diverge on what the primitive package may import.
 *
 * @packageDocumentation
 */

/**
 * Host-agnostic leaf: React, icons and the shared packages only.
 * `@xiangqi-forge/core` contributes presentation data (piece names,
 * captured-group types) — never app modules; time-control is excluded
 * (the clock label arrives pre-formatted by the caller), and localized
 * strings stay caller-supplied props.
 */
export const isAllowedUiPackageImport = (specifier: string): boolean =>
  (specifier === 'react' ||
    specifier === 'react-dom' ||
    specifier === 'lucide-react' ||
    specifier.startsWith('@xiangqi-forge/design') ||
    specifier.startsWith('@xiangqi-forge/core')) &&
  !specifier.startsWith('@xiangqi-forge/core/time-control');
