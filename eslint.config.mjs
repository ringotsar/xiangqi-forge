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
    files: ['eslint.config.mjs'],
    extends: [js.configs.recommended],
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
    files: ['src/**/*.{ts,tsx}', 'packages/core/src/**/*.{ts,tsx}'],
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
  // Ratchet: legacy files above the 500-code-line target are frozen at their
  // current raw line count. Do not raise a ceiling; split the file and remove it
  // from this list once it falls under the target.
  {
    files: ['packages/core/src/game-review/accuracy.ts'],
    rules: { 'max-lines': ['error', { max: 507 }] },
  },
  {
    files: ['packages/core/src/i18n/types.ts'],
    rules: { 'max-lines': ['error', { max: 774 }] },
  },
  { files: ['src/App.tsx'], rules: { 'max-lines': ['error', { max: 1123 }] } },
  {
    files: ['src/modules/board-ui/BoardGrid.tsx'],
    rules: { 'max-lines': ['error', { max: 623 }] },
  },
  {
    files: ['src/modules/board-ui/EngineSettingsModal.tsx'],
    rules: { 'max-lines': ['error', { max: 1022 }] },
  },
  {
    files: ['src/modules/board-ui/GameControls.tsx'],
    rules: { 'max-lines': ['error', { max: 569 }] },
  },
  {
    files: ['src/modules/board-ui/MobileBoardActionBar.tsx'],
    rules: { 'max-lines': ['error', { max: 508 }] },
  },
  {
    files: ['src/modules/board-ui/MobileBoardSheet.tsx'],
    rules: { 'max-lines': ['error', { max: 504 }] },
  },
  {
    files: ['src/modules/board-ui/PgnImportModal.tsx'],
    rules: { 'max-lines': ['error', { max: 722 }] },
  },
  {
    files: ['src/modules/board-ui/PieceIcon.tsx'],
    rules: { 'max-lines': ['error', { max: 898 }] },
  },
  {
    files: ['src/modules/board-ui/SetupScreen.tsx'],
    rules: { 'max-lines': ['error', { max: 1033 }] },
  },
  {
    files: ['src/modules/board-ui/Sidebar.tsx'],
    rules: { 'max-lines': ['error', { max: 604 }] },
  },
  {
    files: ['src/modules/board-ui/ThemeSelector.tsx'],
    rules: { 'max-lines': ['error', { max: 716 }] },
  },
  {
    files: ['src/modules/board-ui/XiangqiBoard.tsx'],
    rules: { 'max-lines': ['error', { max: 782 }] },
  },
  {
    files: ['src/modules/board-ui/themes.ts'],
    rules: { 'max-lines': ['error', { max: 673 }] },
  },
  {
    files: ['src/modules/engine/engine-service.ts'],
    rules: { 'max-lines': ['error', { max: 914 }] },
  },
  {
    files: ['src/modules/game-mode/useGameModeController.ts'],
    rules: { 'max-lines': ['error', { max: 974 }] },
  },
  {
    files: ['src/modules/game-mode/useMatchSetup.ts'],
    rules: { 'max-lines': ['error', { max: 519 }] },
  },
  {
    files: ['src/modules/solo-game/SoloGamePanel.tsx'],
    rules: { 'max-lines': ['error', { max: 700 }] },
  },
);
