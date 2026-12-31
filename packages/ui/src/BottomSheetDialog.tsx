/**
 * Bottom-sheet dialog for phones: a drawer flush with the screen bottom.
 *
 * @remarks
 * Wraps {@link ModalShell} with the always-bottom placement and owns the
 * drawer panel shape: full width, only the top corners rounded (the panel
 * sits flush with the bottom edge, so rounded bottom corners would look
 * clipped). This is the mobile presentation — desktop dialogs are centered
 * modals (`ModalShell` with `align="center"`), so callers mount this
 * component on phones only and branch by viewport. Callers pass only the
 * appearance through `panelClassName` (background, border, padding…) —
 * never width or radius, which belong to the sheet. Behaviour (focus trap,
 * Escape, backdrop dismissal, body scroll lock, keyboard inset) stays with
 * {@link ModalShell}.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ModalShell, type ModalShellProps } from './ModalShell';

/**
 * Properties of {@link BottomSheetDialog}: every {@link ModalShell} prop
 * except the placement (`align`, always bottom) and the panel classes.
 */
export interface BottomSheetDialogProps extends Omit<ModalShellProps, 'align' | 'panelClassName'> {
  /**
   * Appearance classes of the panel (background, border, padding). Width
   * and corner radius are owned by the sheet: do not repeat them here.
   */
  readonly panelClassName?: string | undefined;
}

/**
 * Classes of the sheet panel shape: full width, top corners rounded,
 * square bottom corners flush with the screen bottom.
 */
export const BOTTOM_SHEET_PANEL_CLASS = 'w-full rounded-t-3xl';

/** Dialog presented as a bottom drawer flush with the screen bottom (phones). */
export const BottomSheetDialog: React.FC<BottomSheetDialogProps> = ({
  panelClassName,
  ...shellProps
}) => (
  <ModalShell
    {...shellProps}
    align="bottom"
    panelClassName={`${BOTTOM_SHEET_PANEL_CLASS}${panelClassName ? ` ${panelClassName}` : ''}`}
  />
);
