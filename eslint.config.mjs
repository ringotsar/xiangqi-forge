import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'public/engine/',
    'scripts/',
    'dist/',
    'dist-ssr/',
    'build/',
    'out/',
    'coverage/',
    'playwright-report/',
    'test-results/',
    '.cache/',
    '.vite/',
  ]),
  {
    files: ['eslint.config.mjs', 'eslint.size-warnings.config.mjs'],
    extends: [js.configs.recommended],
  },
  {
    files: ['AGENTS.md'],
    processor: {
      // Preserve line breaks while making arbitrary Markdown parseable as JavaScript.
      preprocess: (text) => [text.replace(/[^\r\n]/g, ' ')],
      postprocess: (messages) => messages.flat(),
    },
    rules: {
      'max-lines': ['error', { max: 219, skipBlankLines: false, skipComments: false }],
    },
  },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { args: 'all', argsIgnorePattern: '^_', reportUsedIgnorePattern: true },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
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
        'error',
        {
          max: 500,
          skipBlankLines: true,
          skipComments: true,
        },
      ],
    },
  },
);
