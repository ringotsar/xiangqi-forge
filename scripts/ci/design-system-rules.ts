/**
 * Exposes the application's move legality check to the standalone design reference.
 *
 * @packageDocumentation
 */
import { isMoveLegal } from '../../packages/core/src/xiangqi-core/rules';

Object.assign(globalThis, { designSystemIsMoveLegal: isMoveLegal });
