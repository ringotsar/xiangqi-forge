/**
 * Architecture boundary tests guarding workspace isolation, test-code separation,
 * `@xiangqi-forge/core` purity, bundler portability (Vite + Metro), and provenance.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import ts from 'typescript';

function getSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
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
  return ts.preProcessFile(source, true, true).importedFiles.map((entry) => entry.fileName);
}

describe('import specifier extraction', () => {
  it('handles imports and exports without treating comments as code', () => {
    const source = `// import 'ignored';
      import type { Item } from 'types';
      import 'side-effect';
      export { Item } from 'reexport';
      const lazy = import('dynamic');
      const common = require('required');`;
    expect(extractImportSpecifiers(source)).toEqual([
      'types',
      'side-effect',
      'reexport',
      'dynamic',
      'required',
    ]);
  });
});

const FORBIDDEN_CORE_GLOBALS = new Set([
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'Worker',
  'SharedWorker',
  'AudioContext',
  'Blob',
  'HTMLElement',
  'SVGElement',
  'CustomEvent',
  'requestAnimationFrame',
]);

/** Walks the TypeScript AST so string literals, comments, and property names never cause false positives. */
/** One relative import statement of a module file, with the flag that decides its fallout. */
interface RelativeImport {
  /** What the file writes in `from '…'`, relative to its own folder. */
  readonly specifier: string;
  /** True for `import type` / `export type`: erased at compile time, so no runtime edge. */
  readonly typeOnly: boolean;
}

/**
 * Lists the relative imports of one file, read from the TypeScript AST.
 *
 * @remarks
 * A regular expression would also catch `from` inside comments and strings, and
 * would miss whether a statement survives compilation. Both matter here: a runtime
 * cycle can deadlock module initialisation, a type-only cycle cannot.
 */
function collectRelativeImports(filePath: string): RelativeImport[] {
  const source = fs.readFileSync(filePath, 'utf-8');
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const imports: RelativeImport[] = [];
  for (const statement of sf.statements) {
    const isImport = ts.isImportDeclaration(statement);
    const isExport = ts.isExportDeclaration(statement);
    if (!isImport && !isExport) continue;
    const specifier = statement.moduleSpecifier;
    if (!specifier || !ts.isStringLiteral(specifier) || !specifier.text.startsWith('.')) continue;
    const typeOnly = isImport ? statement.importClause?.isTypeOnly === true : statement.isTypeOnly;
    imports.push({ specifier: specifier.text, typeOnly });
  }

  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      node.arguments.length === 1 &&
      ts.isStringLiteralLike(node.arguments[0]) &&
      node.arguments[0].text.startsWith('.') &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      imports.push({ specifier: node.arguments[0].text, typeOnly: false });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return imports;
}

/** Resolves a relative specifier to the file it designates, or `null` when nothing matches. */
function resolveModuleFile(fromFile: string, specifier: string): string | null {
  const base = path.normalize(path.join(path.dirname(fromFile), specifier));
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  for (const candidate of [
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function isTestSourcePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return (
    /(?:^|\/)(?:__tests__|tests)(?:\/|$)/.test(normalized) ||
    /\.(?:test|spec)(?:\.[cm]?[jt]sx?)?$/.test(normalized)
  );
}

/** True when the import lands in the given module folder, however deep. */
function landsIn(specifier: string, folder: string): boolean {
  return new RegExp(`(?:^|/)${folder}(?:/|$)`).test(specifier);
}

function findForbiddenGlobalOrBundlerUsages(filePath: string, source: string): string[] {
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const hits = new Set<string>();

  function visit(node: ts.Node): void {
    // Forbid Vite/webpack-specific dynamic module graphs (`import.meta.glob`, `import.meta.env`, `require.context`).
    if (ts.isMetaProperty(node) && node.keywordToken === ts.SyntaxKind.ImportKeyword) {
      const parent = node.parent;
      if (ts.isPropertyAccessExpression(parent)) {
        hits.add(`import.meta.${parent.name.text}`);
      } else {
        hits.add('import.meta');
      }
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'require' &&
      node.name.text === 'context'
    ) {
      hits.add('require.context');
    }
    if (ts.isIdentifier(node) && FORBIDDEN_CORE_GLOBALS.has(node.text)) {
      const parent = node.parent;
      const isPropertyName =
        (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
        (ts.isPropertyAssignment(parent) && parent.name === node) ||
        (ts.isPropertySignature(parent) && parent.name === node) ||
        (ts.isMethodDeclaration(parent) && parent.name === node);
      if (!isPropertyName) {
        hits.add(node.text);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return [...hits];
}

describe('Module architecture boundaries', () => {
  const cwd = process.cwd();
  const pureFoundationDirs = [
    'packages/core/src/xiangqi-core',
    'packages/core/src/engine',
    'packages/core/src/pgn-parser',
    'src/modules/xiangqi-core',
    'src/modules/engine',
  ];

  // UI, game flow, and high-level modules strictly forbidden for core, engine, and parser
  const FORBIDDEN_MODULES_PATTERN =
    /(?:^|\/)(board-ui|game-mode|solo-game|game-review|time-control|theme|i18n|pgn-export)(?:$|\/)/;

  it('ensures core, engine and pgn-parser never import UI or higher-level modules', () => {
    const violations: { file: string; importSpecifier: string }[] = [];

    for (const modDir of pureFoundationDirs) {
      const files = getSourceFiles(path.resolve(cwd, modDir));

      for (const filePath of files) {
        const imports = extractImportSpecifiers(fs.readFileSync(filePath, 'utf-8'));

        for (const spec of imports) {
          if (FORBIDDEN_MODULES_PATTERN.test(spec)) {
            violations.push({
              file: path.relative(cwd, filePath).replace(/\\/g, '/'),
              importSpecifier: spec,
            });
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps @xiangqi-forge/core free of UI frameworks, host-app imports, Node builtins, DOM globals and bundler-only APIs', () => {
    const coreFiles = getSourceFiles(path.resolve(cwd, 'packages/core/src'));
    expect(coreFiles.length).toBeGreaterThan(0);

    const FORBIDDEN_CORE_IMPORT =
      /^(?:react|react-dom|react-native|expo(?:$|[-/])|lucide-react|node:)|(?:^|\/)(?:apps|src|board-ui|audio|theme)(?:$|\/)/;

    const importViolations: { file: string; importSpecifier: string }[] = [];
    const runtimeViolations: { file: string; symbol: string }[] = [];
    const tsxFiles: string[] = [];

    for (const filePath of coreFiles) {
      const rel = path.relative(cwd, filePath).replace(/\\/g, '/');
      if (filePath.endsWith('.tsx')) {
        tsxFiles.push(rel);
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      for (const spec of extractImportSpecifiers(content)) {
        if (FORBIDDEN_CORE_IMPORT.test(spec)) {
          importViolations.push({ file: rel, importSpecifier: spec });
        }
      }

      for (const symbol of findForbiddenGlobalOrBundlerUsages(rel, content)) {
        runtimeViolations.push({ file: rel, symbol });
      }
    }

    expect(tsxFiles).toEqual([]);
    expect(importViolations).toEqual([]);
    expect(runtimeViolations).toEqual([]);
  });

  it('keeps @xiangqi-forge/design free of UI frameworks, host-app imports, storage, Node builtins, DOM globals and bundler-only APIs', () => {
    const designFiles = getSourceFiles(path.resolve(cwd, 'packages/design/src'));
    expect(designFiles.length).toBeGreaterThan(0);

    const FORBIDDEN_DESIGN_IMPORT =
      /^(?:react|react-dom|react-native|expo(?:$|[-/])|lucide-react|node:)|(?:^|\/)(?:apps|src|board-ui|audio|theme|preferences)(?:$|\/)/;

    const importViolations: { file: string; importSpecifier: string }[] = [];
    const runtimeViolations: { file: string; symbol: string }[] = [];
    const tsxFiles: string[] = [];

    for (const filePath of designFiles) {
      const rel = path.relative(cwd, filePath).replace(/\\/g, '/');
      if (filePath.endsWith('.tsx')) {
        tsxFiles.push(rel);
      }

      const content = fs.readFileSync(filePath, 'utf-8');
      for (const spec of extractImportSpecifiers(content)) {
        if (FORBIDDEN_DESIGN_IMPORT.test(spec)) {
          importViolations.push({ file: rel, importSpecifier: spec });
        }
      }

      for (const symbol of findForbiddenGlobalOrBundlerUsages(rel, content)) {
        runtimeViolations.push({ file: rel, symbol });
      }
    }

    expect(tsxFiles).toEqual([]);
    expect(importViolations).toEqual([]);
    expect(runtimeViolations).toEqual([]);
  });

  it('prevents application source from importing test modules', () => {
    const applicationFiles = [
      ...getSourceFiles(path.resolve(cwd, 'src')),
      ...getSourceFiles(path.resolve(cwd, 'packages/core/src')),
      ...getSourceFiles(path.resolve(cwd, 'packages/design/src')),
      ...getSourceFiles(path.resolve(cwd, 'packages/ui/src')),
      ...getSourceFiles(path.resolve(cwd, 'apps/design-system/src')),
    ].filter((filePath) => !isTestSourcePath(path.relative(cwd, filePath)));
    const violations: { file: string; importSpecifier: string }[] = [];

    for (const filePath of applicationFiles) {
      for (const { specifier } of collectRelativeImports(filePath)) {
        const target = resolveModuleFile(filePath, specifier);
        if (
          isTestSourcePath(specifier) ||
          (target !== null && isTestSourcePath(path.relative(cwd, target)))
        ) {
          violations.push({
            file: path.relative(cwd, filePath).replace(/\\/g, '/'),
            importSpecifier: specifier,
          });
        }
      }
    }

    expect(
      violations,
      'Application source must not depend on test directories or test files.',
    ).toEqual([]);
  });

  it('keeps packages/core/tsconfig.json and packages/design/tsconfig.json independent of DOM type libraries', () => {
    for (const configPath of ['packages/core/tsconfig.json', 'packages/design/tsconfig.json']) {
      const raw = fs.readFileSync(path.resolve(cwd, configPath), 'utf-8');
      const parsed = JSON.parse(raw) as { compilerOptions?: { lib?: string[] } };
      const libs = (parsed.compilerOptions?.lib ?? []).map((lib) => lib.toUpperCase());
      expect(libs).toContain('ES2022');
      expect(libs).not.toContain('DOM');
      expect(libs).not.toContain('DOM.ITERABLE');
    }
  });

  it('keeps the player-display projection independent of UI, React and i18n', () => {
    const filePath = path.resolve(cwd, 'packages/core/src/game-mode/player-display.ts');
    const imports = extractImportSpecifiers(fs.readFileSync(filePath, 'utf-8'));
    const forbidden = /(?:^|\/)(board-ui|i18n|theme|audio|game-review)(?:$|\/)|^react(?:$|\/)/;
    expect(imports.filter((specifier) => forbidden.test(specifier))).toEqual([]);
  });

  it('ensures audio is only coordinated by useXiangqiGameSession hook and forbidden elsewhere in pure modules', () => {
    const AUDIO_PATTERN = /(?:^|\/)audio(?:$|\/)/;
    const violations: { file: string; importSpecifier: string }[] = [];

    for (const modDir of pureFoundationDirs) {
      const files = getSourceFiles(path.resolve(cwd, modDir));

      for (const filePath of files) {
        // AGENTS.md §5.1 documents useXiangqiGameSession as the sole hook boundary coordinating timers and audio
        if (filePath.endsWith('useXiangqiGameSession.ts')) {
          continue;
        }

        const imports = extractImportSpecifiers(fs.readFileSync(filePath, 'utf-8'));
        for (const spec of imports) {
          if (AUDIO_PATTERN.test(spec)) {
            violations.push({
              file: path.relative(cwd, filePath).replace(/\\/g, '/'),
              importSpecifier: spec,
            });
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps unverified editorial game data out of shared packages (provenance.md §4)', () => {
    const packageFiles = getSourceFiles(path.resolve(cwd, 'packages')).map((filePath) =>
      path.relative(cwd, filePath).replace(/\\/g, '/'),
    );
    expect(
      packageFiles.filter(
        (file) => file.includes('memorable-games-data') || file.includes('dan-ti-pao-game'),
      ),
    ).toEqual([]);
  });

  it('keeps the preference layer free of React and of feature UI modules', () => {
    const files = getSourceFiles(path.resolve(cwd, 'src/modules/preferences'));
    expect(files.length).toBeGreaterThan(0);

    const violations: { file: string; importSpecifier: string }[] = [];

    for (const filePath of files) {
      const rel = path.relative(cwd, filePath).replace(/\\/g, '/');
      if (filePath.endsWith('.tsx')) {
        violations.push({ file: rel, importSpecifier: '<tsx component>' });
      }
      for (const spec of extractImportSpecifiers(fs.readFileSync(filePath, 'utf-8'))) {
        // The preference layer may read the domain package and zod, and its own files.
        // Anything else — including `../theme/types` and `../audio/types`, which used to
        // be allowed — closes a folder cycle: the audio and theme modules read the
        // registry to store their preferences. Their contracts live here instead
        // (`theme-mode.ts`, `sound-settings.ts`) and are re-exported from there.
        if (spec.startsWith('@xiangqi-forge/core/') || spec === 'zod' || spec.startsWith('./')) {
          continue;
        }
        violations.push({ file: rel, importSpecifier: spec });
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps the screens reached by an action out of the initial bundle (lot A)', () => {
    const app = fs.readFileSync(path.resolve(cwd, 'src/App.tsx'), 'utf-8');

    // The barrel re-exports all five screens next to the hooks: importing it would
    // put every screen back into the initial bundle.
    expect(extractImportSpecifiers(app)).not.toContain('./modules/app-shell');

    for (const screen of [
      'BoardWorkspace',
      'SetupRoute',
      'MatchResultModals',
      'Sidebar',
      'AppSharedModals',
    ]) {
      expect(app).toMatch(new RegExp(`const ${screen} = lazy\\(\\(`));
    }

    // The landing screen is drawn immediately: deferring it would add a round trip
    // without removing a byte, so it must stay a plain static import.
    expect(app).toMatch(/import \{ HomeScreen \} from '\.\/modules\/app-shell\/HomeScreen';/);
  });

  /** Production source files across `src/modules`, `packages/ui/src`, and `apps/design-system/src`. */
  function moduleSourceFiles(): string[] {
    return ['src/modules', 'packages/ui/src', 'apps/design-system/src']
      .flatMap((dir) => getSourceFiles(path.resolve(cwd, dir)))
      .filter((file) => !/\.test\.tsx?$/.test(file));
  }

  it('keeps every runtime import cycle inside a single module folder', () => {
    const files = moduleSourceFiles();
    const known = new Set(files);
    const adjacency = new Map<string, string[]>();
    for (const file of files) {
      const targets = new Set<string>();
      for (const { specifier, typeOnly } of collectRelativeImports(file)) {
        // A type-only import disappears at compilation and cannot deadlock
        // initialisation, so it is not an edge of this graph.
        if (typeOnly) continue;
        const target = resolveModuleFile(file, specifier);
        if (target && known.has(target)) targets.add(target);
      }
      adjacency.set(file, [...targets]);
    }

    // Tarjan: every strongly connected component of size above one is a cycle.
    let counter = 0;
    const indices = new Map<string, number>();
    const lowLinks = new Map<string, number>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const cycles: string[][] = [];

    const visit = (node: string): void => {
      indices.set(node, counter);
      lowLinks.set(node, counter);
      counter += 1;
      stack.push(node);
      onStack.add(node);

      for (const next of adjacency.get(node) ?? []) {
        if (!indices.has(next)) {
          visit(next);
          lowLinks.set(node, Math.min(lowLinks.get(node) ?? 0, lowLinks.get(next) ?? 0));
        } else if (onStack.has(next)) {
          lowLinks.set(node, Math.min(lowLinks.get(node) ?? 0, indices.get(next) ?? 0));
        }
      }

      if (lowLinks.get(node) === indices.get(node)) {
        const component: string[] = [];
        let popped: string | undefined;
        do {
          popped = stack.pop();
          if (popped === undefined) break;
          onStack.delete(popped);
          component.push(popped);
        } while (popped !== node);
        if (component.length > 1) cycles.push(component);
      }
    };

    for (const file of files) {
      if (!indices.has(file)) visit(file);
    }

    const spanning = cycles
      .filter((component) => new Set(component.map((file) => path.dirname(file))).size > 1)
      .map((component) => component.map((file) => path.relative(cwd, file)).join(' <-> '));

    expect(spanning).toEqual([]);
  });

  it('keeps board-ui a drawing module, free of game flow', () => {
    const violations: string[] = [];
    for (const file of getSourceFiles(path.resolve(cwd, 'src/modules/board-ui'))) {
      for (const { specifier, typeOnly } of collectRelativeImports(file)) {
        if (typeOnly) continue;
        for (const folder of [
          'game-mode',
          'game-review',
          'solo-game',
          'pgn-export',
          'time-control',
        ]) {
          if (landsIn(specifier, folder)) {
            violations.push(`${path.relative(cwd, file)} -> ${specifier}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps the game modules free of board-ui', () => {
    const violations: string[] = [];
    for (const folder of ['game-mode', 'game-review', 'solo-game', 'pgn-export']) {
      for (const file of getSourceFiles(path.resolve(cwd, 'src/modules', folder))) {
        for (const { specifier } of collectRelativeImports(file)) {
          if (landsIn(specifier, 'board-ui')) {
            violations.push(`${path.relative(cwd, file)} -> ${specifier}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps @xiangqi-forge/ui host-agnostic: shared packages and icons only, never a host app module', () => {
    const folder = path.resolve(cwd, 'packages/ui/src');
    const files = getSourceFiles(folder);
    expect(files.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const file of files) {
      for (const spec of extractImportSpecifiers(fs.readFileSync(file, 'utf-8'))) {
        if (spec.startsWith('.')) {
          const target = resolveModuleFile(file, spec);
          if (!target || !target.startsWith(`${folder}${path.sep}`)) {
            violations.push(`${path.relative(cwd, file)} -> ${spec}`);
          }
          continue;
        }
        // Host-agnostic leaf: React, icons and the shared packages only.
        // `@xiangqi-forge/core` contributes presentation data (piece names,
        // captured-group types) — never app modules; time-control is
        // excluded (the clock label arrives pre-formatted by the caller),
        // and localized strings stay caller-supplied props.
        const allowed =
          (spec === 'react' ||
            spec === 'react-dom' ||
            spec === 'lucide-react' ||
            spec.startsWith('@xiangqi-forge/design') ||
            spec.startsWith('@xiangqi-forge/core')) &&
          !spec.startsWith('@xiangqi-forge/core/time-control');
        if (!allowed) {
          violations.push(`${path.relative(cwd, file)} -> ${spec}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps src/ and apps/design-system/ strictly isolated from each other', () => {
    const appFiles = getSourceFiles(path.resolve(cwd, 'src')).filter(
      (filePath) => !isTestSourcePath(path.relative(cwd, filePath)),
    );
    const appViolations: string[] = [];
    for (const file of appFiles) {
      for (const spec of extractImportSpecifiers(fs.readFileSync(file, 'utf-8'))) {
        if (/apps\/design-system|@xiangqi-forge\/design-system/.test(spec)) {
          appViolations.push(`${path.relative(cwd, file)} -> ${spec}`);
        }
      }
    }
    expect(appViolations).toEqual([]);

    const designRoot = path.resolve(cwd, 'apps/design-system/src');
    const designFiles = getSourceFiles(designRoot);
    expect(designFiles.length).toBeGreaterThan(0);
    const designViolations: string[] = [];
    for (const file of designFiles) {
      for (const spec of extractImportSpecifiers(fs.readFileSync(file, 'utf-8'))) {
        if (spec.startsWith('.')) {
          const target = resolveModuleFile(file, spec);
          if (target && !target.startsWith(`${designRoot}${path.sep}`)) {
            designViolations.push(`${path.relative(cwd, file)} -> ${spec}`);
          }
          continue;
        }
        const allowed =
          spec === 'react' ||
          spec === 'react-dom' ||
          spec === 'react-dom/client' ||
          spec === 'lucide-react' ||
          spec === '@xiangqi-forge/ui' ||
          spec.startsWith('@xiangqi-forge/ui/') ||
          spec === '@xiangqi-forge/design' ||
          spec.startsWith('@xiangqi-forge/design/') ||
          spec.startsWith('@xiangqi-forge/core/');
        if (!allowed) {
          designViolations.push(`${path.relative(cwd, file)} -> ${spec}`);
        }
      }
    }
    expect(designViolations).toEqual([]);
  });

  it('keeps the eight dictionaries out of the i18n barrel (lot B)', () => {
    const barrel = fs.readFileSync(path.resolve(cwd, 'packages/core/src/i18n/index.ts'), 'utf-8');
    // The aggregate drags all eight dictionaries into whoever imports the barrel: it is
    // reachable through `@xiangqi-forge/core/i18n/dictionaries`, never from here.
    expect(extractImportSpecifiers(barrel)).not.toContain('./dictionaries');

    // The application reads the default dictionary and the loaders; a direct import of
    // the aggregate anywhere under `src/` would undo the on-demand loading.
    const appFiles = getSourceFiles(path.resolve(cwd, 'src')).filter(
      (file) => !/\.test\.tsx?$/.test(file),
    );
    const offenders = appFiles
      .filter((file) => /core\/i18n\/dictionaries/.test(fs.readFileSync(file, 'utf-8')))
      .map((file) => path.relative(cwd, file));

    expect(offenders).toEqual([]);
  });

  it('keeps the game catalogue out of the entry chunk: deep import for the session, lazy-only barrel importers (PR #327)', () => {
    // Same shape as the i18n dictionaries above: the barrel is the trap. `game-database/index.ts`
    // instantiates `GameDatabase` on the whole curated catalogue, so importing it from the session
    // hook — created by `App.tsx`, hence eager — puts every game in the entry chunk. The deep
    // import is deliberate, justified in docs/reference/module-responsibilities.md §3.4, and this
    // test stops a future "back to the barrel" cleanup from undoing it silently.
    const session = fs.readFileSync(
      path.resolve(cwd, 'src/modules/xiangqi-core/useXiangqiGameSession.ts'),
      'utf-8',
    );
    const sessionSpecifiers = extractImportSpecifiers(session);
    expect(sessionSpecifiers).toContain('../game-database/dan-ti-pao-game');
    expect(sessionSpecifiers).not.toContain('../game-database');
    expect(sessionSpecifiers).not.toContain('../game-database/index');

    // The exception is only meaningful while the barrel still pulls the catalogue in.
    const barrel = fs.readFileSync(
      path.resolve(cwd, 'src/modules/game-database/index.ts'),
      'utf-8',
    );
    expect(extractImportSpecifiers(barrel)).toContain('./memorable-games-data');

    // Guarding the session file alone was not enough: any other eager importer of the barrel
    // would drag the catalogue back into the entry chunk, silently. The only runtime importers
    // of the barrel allowed anywhere under src/ are the two import-modal views, reachable
    // exclusively through the lazy `AppSharedModals` chunk. A new entry here must prove it stays
    // out of the eager graph; type-only imports never reach the bundle and stay free.
    const normalizeRel = (file: string) => path.relative(cwd, file).split(path.sep).join('/');
    const srcDir = path.resolve(cwd, 'src');
    const prodFiles = getSourceFiles(srcDir).filter((file) => !/\.test\.tsx?$/.test(file));
    const importsByFile = new Map<string, RelativeImport[]>();
    for (const file of prodFiles) {
      importsByFile.set(file, collectRelativeImports(file));
    }
    const runtimeImportersOf = (
      targetRel: string,
      options?: { excludedDir?: string; excludedFile?: string },
    ): string[] => {
      const targetAbs = path.resolve(cwd, targetRel);
      const excludedAbs = options?.excludedDir
        ? `${path.resolve(cwd, options.excludedDir)}${path.sep}`
        : null;
      const excludedFileAbs = options?.excludedFile
        ? path.resolve(cwd, options.excludedFile)
        : null;
      return prodFiles
        .filter(
          (file) => (!excludedAbs || !file.startsWith(excludedAbs)) && file !== excludedFileAbs,
        )
        .filter((file) =>
          (importsByFile.get(file) ?? []).some(
            (entry) => !entry.typeOnly && resolveModuleFile(file, entry.specifier) === targetAbs,
          ),
        )
        .map(normalizeRel)
        .sort();
    };

    // Resolving the specifier catches both `'../game-database'` and `'../game-database/index'`.
    expect(
      runtimeImportersOf('src/modules/game-database/index.ts', {
        excludedDir: 'src/modules/game-database',
      }),
    ).toEqual([
      'src/modules/app-shell/PgnDatabaseBrowser.tsx',
      'src/modules/board-ui/PgnImportTab.tsx',
    ]);

    // Guard against direct imports bypassing the barrel and pulling the catalogue into the entry.
    for (const catalogFile of [
      'src/modules/game-database/memorable-games-data.ts',
      'src/modules/game-database/game-database.ts',
      'src/modules/game-database/sample-games.ts',
    ]) {
      expect(
        runtimeImportersOf(catalogFile, { excludedDir: 'src/modules/game-database' }),
        `Direct runtime imports of ${catalogFile} bypass the lazy catalogue guard`,
      ).toEqual([]);
    }

    // Also prove the two views stay reachable exclusively via the lazy `AppSharedModals` chunk.
    expect(runtimeImportersOf('src/modules/app-shell/PgnDatabaseBrowser.tsx')).toEqual([
      'src/modules/app-shell/PgnImportModal.tsx',
    ]);
    expect(runtimeImportersOf('src/modules/board-ui/PgnImportTab.tsx')).toEqual([
      'src/modules/app-shell/PgnImportModal.tsx',
    ]);
    expect(runtimeImportersOf('src/modules/app-shell/PgnImportModal.tsx')).toEqual([
      'src/modules/app-shell/AppSharedModals.tsx',
    ]);
    // The `app-shell` barrel re-exports `AppSharedModals`; ensure nothing (including siblings
    // inside `app-shell`) imports that barrel at runtime.
    expect(runtimeImportersOf('src/modules/app-shell/AppSharedModals.tsx')).toEqual([
      'src/App.tsx',
      'src/modules/app-shell/index.ts',
    ]);
    expect(
      runtimeImportersOf('src/modules/app-shell/index.ts', {
        excludedFile: 'src/modules/app-shell/index.ts',
      }),
    ).toEqual([]);

    const appSource = fs.readFileSync(path.resolve(cwd, 'src/App.tsx'), 'utf-8');
    expect(appSource).toMatch(
      /lazy\(\s*\(\)\s*=>\s*import\(['"]\.\/modules\/app-shell\/AppSharedModals['"]\)/,
    );
    expect(appSource).not.toMatch(
      /^\s*import\s+(?!type\b)[^;]*['"]\.\/modules\/app-shell\/AppSharedModals['"]/m,
    );
  });

  it('n’écrit aucune référence pendant le rendu (lot E)', () => {
    // Une référence écrite pendant le rendu fuit d'un rendu abandonné : la valeur reste,
    // alors que l'état affiché ne l'est pas. Les hooks doivent remplir leurs miroirs dans un
    // effet (de préférence `useLayoutEffect`, pour que les rappels voient la valeur à jour)
    // ou dans le setter qui change la valeur.
    const WRAPPER = /^use(Effect|LayoutEffect|InsertionEffect|Callback|Memo|ImperativeHandle)$/;
    // L'unique exception, assumée : un « rendu précédent » ne peut pas être lu par un effet,
    // puisqu'il faudrait attendre le rendu suivant pour l'avoir.
    const ALLOWED = new Set(['src/modules/engine/useEngineAnalysis.ts:heldEvaluationRef']);
    const violations: string[] = [];

    const roots = ['src', 'packages/ui/src', 'apps/design-system/src'];
    for (const filePath of roots.flatMap((dir) => getSourceFiles(path.resolve(cwd, dir)))) {
      const rel = path.relative(cwd, filePath).replace(/\\/g, '/');
      if (rel.includes('/tests/') || /\.test\.tsx?$/.test(rel)) continue;
      const source = ts.createSourceFile(
        filePath,
        fs.readFileSync(filePath, 'utf-8'),
        ts.ScriptTarget.Latest,
        true,
        rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );

      const visit = (node: ts.Node): void => {
        if (
          ts.isBinaryExpression(node) &&
          node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
          ts.isPropertyAccessExpression(node.left) &&
          node.left.name.text === 'current'
        ) {
          // La fonction englobante la plus proche : si c'est un composant ou un hook, on est
          // dans le corps du rendu ; si c'est un gestionnaire ou un effet, on n'y est pas.
          let enclosing: ts.Node | undefined = node.parent;
          while (enclosing && !ts.isFunctionLike(enclosing)) enclosing = enclosing.parent;
          const parent = enclosing?.parent;
          const wrapped =
            parent !== undefined &&
            ts.isCallExpression(parent) &&
            ts.isIdentifier(parent.expression) &&
            WRAPPER.test(parent.expression.text);
          const name = (enclosing as ts.FunctionLikeDeclaration | undefined)?.name;
          const nameText = name && ts.isIdentifier(name) ? name.text : '<anonyme>';
          const inRenderBody = !wrapped && (/^use[A-Z]/.test(nameText) || /^[A-Z]/.test(nameText));
          if (inRenderBody) {
            const id = `${rel}:${node.left.expression.getText()}`;
            if (!ALLOWED.has(id)) violations.push(id);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }

    expect(
      violations,
      'Ces références sont écrites pendant le rendu. Les remplir dans un `useLayoutEffect` ' +
        '(ou dans le setter, si un gestionnaire doit la lire avant le rendu suivant) : ' +
        violations.join(', '),
    ).toEqual([]);
  });

  it('prevents material constants from being re-declared in board-ui', () => {
    const capturedUi = fs.readFileSync(
      path.resolve(cwd, 'src/modules/board-ui/captured-pieces.ts'),
      'utf-8',
    );
    expect(capturedUi).not.toMatch(
      /export\s+const\s+(?:PIECE_MATERIAL_VALUES|STARTING_PIECE_COUNTS)/,
    );
  });
});
