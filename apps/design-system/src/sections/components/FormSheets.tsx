/**
 * Component usage sheets §6.9 (Input/Search/Textarea/Readonly), §6.10
 * (Dropdown), §6.11 (Segmented Control), §6.12 (Switch), and §6.13 (Slider).
 *
 * @remarks
 * Composite: each group of sheets lives in its own file (issue #347,
 * lot 11) and renders here in the original order.
 *
 * @packageDocumentation
 */
import React from 'react';
import { FieldInputSheet } from './FieldInputSheet';
import { DropdownSegmentedSheets } from './DropdownSegmentedSheets';
import { SwitchSliderSheets } from './SwitchSliderSheets';

/** Renders §6.9 through §6.13. */
export const FormSheets: React.FC = () => (
  <>
    <FieldInputSheet />
    <DropdownSegmentedSheets />
    <SwitchSliderSheets />
  </>
);
