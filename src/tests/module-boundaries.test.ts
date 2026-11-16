/**
 * Architecture boundary tests ensuring pure modules never import UI or higher-level modules.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

function getSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getSourceFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      files.push(fullPath);
    }
  }
  return files;
}

function extractImportSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const regex = /(?:import|export)\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null = null;
  while ((match = regex.exec(source)) !== null) {
    const spec = match[1];
    if (spec) {
      specifiers.push(spec);
    }
  }
  return specifiers;
}

describe('Module architecture boundaries', () => {
  const pureModules = [
    'src/modules/xiangqi-core',
    'src/modules/engine',
    'src/modules/pgn-parser',
  ];

  // UI, game flow, and high-level modules strictly forbidden for core, engine, and parser
  const FORBIDDEN_MODULES_PATTERN =
    /(?:^|\/)(board-ui|game-mode|solo-game|game-review|time-control|theme|i18n|pgn-export)(?:$|\/)/;

  it('ensures core, engine and pgn-parser never import UI or higher-level modules', () => {
    const violations: { file: string; importSpecifier: string }[] = [];

    for (const modDir of pureModules) {
      const rootPath = path.resolve(process.cwd(), modDir);
      const files = getSourceFiles(rootPath);

      for (const filePath of files) {
        const content = fs.readFileSync(filePath, 'utf-8');
        const imports = extractImportSpecifiers(content);

        for (const spec of imports) {
          if (FORBIDDEN_MODULES_PATTERN.test(spec)) {
            violations.push({
              file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
              importSpecifier: spec,
            });
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps the player-display projection independent of UI, React and i18n', () => {
    const filePath = path.resolve(process.cwd(), 'src/modules/game-mode/player-display.ts');
    const imports = extractImportSpecifiers(fs.readFileSync(filePath, 'utf-8'));
    const forbidden = /(?:^|\/)(board-ui|i18n|theme|audio|game-review)(?:$|\/)|^react(?:$|\/)/;
    expect(imports.filter((specifier) => forbidden.test(specifier))).toEqual([]);
  });

  it('ensures audio is only coordinated by useXiangqiGameSession hook and forbidden elsewhere in pure modules', () => {
    const AUDIO_PATTERN = /(?:^|\/)audio(?:$|\/)/;
    const violations: { file: string; importSpecifier: string }[] = [];

    for (const modDir of pureModules) {
      const rootPath = path.resolve(process.cwd(), modDir);
      const files = getSourceFiles(rootPath);

      for (const filePath of files) {
        // AGENTS.md §5.1 documents useXiangqiGameSession as the sole hook boundary coordinating timers and audio
        if (filePath.endsWith('useXiangqiGameSession.ts')) {
          continue;
        }

        const content = fs.readFileSync(filePath, 'utf-8');
        const imports = extractImportSpecifiers(content);

        for (const spec of imports) {
          if (AUDIO_PATTERN.test(spec)) {
            violations.push({
              file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
              importSpecifier: spec,
            });
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
