/**
 * Renders a hexadecimal colour code alongside its opaque visual swatch.
 *
 * @remarks
 * Every rendered hex literal in the charter must stay inside `.hex-value` with
 * an adjacent `.hex-swatch` matching its colour (`e2e/design-system.spec.ts`).
 *
 * @packageDocumentation
 */
import React from 'react';

/** Props accepted by {@link HexSwatch}. */
export interface HexSwatchProps {
  /** Opaque hex value displayed verbatim (e.g. `#0F172A`). */
  readonly hex: string;
}

/** Inline colour swatch paired with its hexadecimal label. */
export const HexSwatch: React.FC<HexSwatchProps> = ({ hex }) => (
  <span className="hex-value">
    <span className="hex-swatch" aria-hidden="true" style={{ backgroundColor: hex }} />
    {hex}
  </span>
);
