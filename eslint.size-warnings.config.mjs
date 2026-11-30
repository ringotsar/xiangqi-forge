/**
 * Advisory size pass (`bun run lint:size`): never blocks.
 *
 * @remarks
 * The blocking 500-code-line cap lives in `eslint.config.mjs` and is enforced by
 * `bun run lint`. This second pass reuses that configuration and overrides only
 * `max-lines`, warning at 300 code lines so a file drifting toward the cap is
 * visible early. It keeps the same accounting (blanks and comments skipped) and
 * the same exclusions (tests, locale dictionaries, declared data files). The
 * warnings are advice: nothing in the gate or CI fails because of them.
 *
 * @packageDocumentation
 */
import base from './eslint.config.mjs';

export default [
  ...base,
  {
    files: [
      'src/**/*.{ts,tsx}',
      'packages/core/src/**/*.{ts,tsx}',
      'packages/design/src/**/*.{ts,tsx}',
    ],
    ignores: [
      'src/tests/**',
      'packages/core/src/i18n/locales/**',
      'src/modules/game-database/memorable-games-data.ts',
    ],
    rules: {
      'max-lines': [
        'warn',
        {
          max: 300,
          skipBlankLines: true,
          skipComments: true,
        },
      ],
    },
  },
];
