/**
 * Keeps the standalone design reference's generated rules aligned with core.
 *
 * @packageDocumentation
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';

test('detects changes to the design reference rules sources', () => {
  const hash = createHash('sha256');
  for (const source of [
    'scripts/ci/design-system-rules.ts',
    'packages/core/src/xiangqi-core/rules.ts',
    'packages/core/src/xiangqi-core/board.ts',
    'packages/core/src/xiangqi-core/constants.ts',
    'src/modules/ui-primitives/segmented-control-behavior.ts',
  ]) {
    hash.update(readFileSync(source));
  }
  const bundle = readFileSync('docs/reference/design-system-rules.js', 'utf8');
  expect(bundle).toContain(`source SHA-256: ${hash.digest('hex')}`);
});
