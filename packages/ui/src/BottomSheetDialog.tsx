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
 * {@link ModalShell}. The panel shape lives in
 * {@link BOTTOM_SHEET_PANEL_CLASS} so non-modal veils that must present as
 * sheets within a region (the paused-match veil) share the exact geometry
 * without taking on modal behaviour.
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

/**
 * Classes of the sheet panel shape: full width, top corners rounded on
 * phones (square bottom corners, flush with the bottom edge), fully
 * rounded as a centered card from `sm`. Shared with non-modal sheet
 * presentations (e.g. the paused-match veil) so both geometries stay
 * identical.
 */
export const BOTTOM_SHEET_PANEL_CLASS = 'w-full rounded-t-3xl sm:rounded-3xl';

/** Dialog that rises as a bottom sheet on phones and centers above `sm`. */
export const BottomSheetDialog: React.FC<BottomSheetDialogProps> = ({
  panelClassName,
  ...shellProps
}) => (
  <ModalShell
    {...shellProps}
    align="responsive"
    panelClassName={`${BOTTOM_SHEET_PANEL_CLASS}${panelClassName ? ` ${panelClassName}` : ''}`}
  />
);
