/**
 * Component usage sheets §6.6 (Button/IconButton), §6.7 (Action Card & Theme
 * Selector), and §6.8 (Content Panel).
 *
 * @remarks
 * Composite: §6.6 lives in `ButtonSheet.tsx`, §6.7/§6.8 in
 * `ActionCardPanelSheets.tsx` (issue #347, lot 11), rendered here in the
 * original order.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ButtonSheet } from './ButtonSheet';
import { ActionCardPanelSheets } from './ActionCardPanelSheets';

/** Renders §6.6 through §6.8. */
export const ActionsSheets: React.FC = () => (
  <>
    <ButtonSheet />
    <ActionCardPanelSheets />
  </>
);
