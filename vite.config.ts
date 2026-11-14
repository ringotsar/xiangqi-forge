/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'path';

function getGitExecutablePath(): string {
  const executableName = process.platform === 'win32' ? 'git.exe' : 'git';
  const executablePath = (process.env.PATH ?? '')
    .split(path.delimiter)
    .filter(Boolean)
    .map((directory) => path.resolve(directory, executableName))
    .find(existsSync);

  if (!executablePath) {
    throw new Error('Git executable was not found in PATH.');
  }

  return executablePath;
}

function getGitCommitMetadata(gitExecutablePath: string): { hash: string; timestamp: string } {
  const output = execFileSync(
    gitExecutablePath,
    ['show', '-s', '--format=%h %cI', 'HEAD'],
    { encoding: 'utf8' },
  ).trim();
  const separatorIndex = output.indexOf(' ');

  if (separatorIndex < 1 || separatorIndex === output.length - 1) {
    throw new Error('Git returned invalid commit metadata.');
  }

  return {
    hash: output.slice(0, separatorIndex),
    timestamp: output.slice(separatorIndex + 1),
  };
}

function getDevelopmentMetadata(): {
  hash: string;
  timestamp: string;
  hasUncommittedChanges: boolean;
} {
  const gitExecutablePath = getGitExecutablePath();

  return {
    ...getGitCommitMetadata(gitExecutablePath),
    hasUncommittedChanges: execFileSync(
      gitExecutablePath,
      ['status', '--porcelain', '--untracked-files=normal'],
      { encoding: 'utf8' },
    ).trim().length > 0,
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  const appVersion = command === 'serve'
    ? getDevelopmentMetadata()
    : { hash: '', timestamp: '', hasUncommittedChanges: false };

  return {
    plugins: [tailwindcss(), react()],
    define: {
      __APP_COMMIT__: JSON.stringify(appVersion.hash),
      __APP_COMMIT_TIMESTAMP__: JSON.stringify(appVersion.timestamp),
      __APP_HAS_UNCOMMITTED_CHANGES__: JSON.stringify(appVersion.hasUncommittedChanges),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    worker: {
      format: 'es',
    },
    server: {
      allowedHosts: ['.e2b.app'],
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
    preview: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
    },
    build: {
      sourcemap: false,
      rolldownOptions: {
        output: {
          comments: {
            legal: false,
          },
          minify: process.env.NODE_ENV === 'production' ? {
            compress: {
              dropConsole: false,
              dropDebugger: true,
            },
          } : false,
        },
      },
    },
    test: {
      exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**'],
    },
  };
});
