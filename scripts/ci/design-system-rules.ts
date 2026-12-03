/**
 * Exposes the application's move legality check to the standalone design reference.
 *
 * @packageDocumentation
 */
import { isMoveLegal } from '../../packages/core/src/xiangqi-core/rules';
import { mountSegmentedControl } from '../../src/modules/ui-primitives/segmented-control-behavior';

Object.assign(globalThis, {
  designSystemIsMoveLegal: isMoveLegal,
  designSystemMountSegmentedControl: mountSegmentedControl,
});
