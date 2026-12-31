/**
 * Bottom-sheet dialog: a drawer flush with the screen bottom on phones,
 * a centered card on wider viewports.
 *
 * @remarks
 * Wraps {@link ModalShell} with the responsive placement and owns the panel
 * shape that placement implies: full width, only the top corners rounded on
 * phones (the panel sits flush with the bottom edge, so rounded bottom
 * corners would look clipped), fully rounded once it becomes a centered
 * card at `sm` and above. Callers pass only the appearance through
 * `panelClassName` (background, border, padding, max width…) — never width
 * or radius, which belong to the sheet. Behaviour (focus trap, Escape,
 * backdrop dismissal, body scroll lock, keyboard inset) stays with
 * {@link ModalShell}.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ModalShell, type ModalShellProps } from './ModalShell';

/**
 * Properties of {@link BottomSheetDialog}: every {@link ModalShell} prop
 * except the placement (`align`, always responsive) and the panel classes.
 */
export interface BottomSheetDialogProps extends Omit<ModalShellProps, 'align' | 'panelClassName'> {
  /**
   * Appearance classes of the panel (background, border, padding, max
   * width). Width and corner radius are owned by the sheet: do not repeat
   * them here.
   */
  readonly panelClassName?: string | undefined;
}

/** Dialog that rises as a bottom sheet on phones and centers above `sm`. */
export const BottomSheetDialog: React.FC<BottomSheetDialogProps> = ({
  panelClassName,
  ...shellProps
}) => (
  <ModalShell
    {...shellProps}
    align="responsive"
    panelClassName={`w-full rounded-t-3xl sm:rounded-3xl${panelClassName ? ` ${panelClassName}` : ''}`}
  />
);
