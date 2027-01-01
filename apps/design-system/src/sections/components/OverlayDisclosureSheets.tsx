/**
 * Component usage sheets §6.14 (Accordion), §6.15 (Progress/Loading),
 * §6.16 (Dialog/ModalShell), §6.17 (Checkbox), §6.18 (Tabs), and
 * §6.19 (Alert & Toast).
 *
 * @remarks
 * Composite: each pair of sheets lives in its own file (issue #347,
 * lot 11) and renders here in the original order.
 *
 * @packageDocumentation
 */
import React from 'react';
import { AccordionProgressSheets } from './AccordionProgressSheets';
import { DialogCheckboxSheets } from './DialogCheckboxSheets';
import { TabsAlertSheets } from './TabsAlertSheets';

/** Renders §6.14 through §6.19. */
export const OverlayDisclosureSheets: React.FC = () => (
  <>
    <AccordionProgressSheets />
    <DialogCheckboxSheets />
    <TabsAlertSheets />
  </>
);
