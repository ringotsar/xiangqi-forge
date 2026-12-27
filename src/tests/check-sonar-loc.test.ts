/**
 * Unit tests for scripts/ci/check-sonar-loc.mjs.
 */
import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  SONAR_FREE_TIER_LOC,
  WARN_AT_LOC,
  HARD_AT_LOC,
  parseSonarProperties,
  splitSonarList,
  globToRegExp,
  loadSonarExclusions,
  isExcludedFromSonar,
  countNloc,
  collectSonarLoc,
  buildLocSummaryMarkdown,
  buildLocAnnotation,
  escapeWorkflowCommand,
  runSonarLocCheck,
} from '../../scripts/ci/check-sonar-loc.mjs';

const REPO_ROOT = join(import.meta.dir, '..', '..');

/** Thresholds as the guard uses them in production. */
const OPTS = { warnAt: WARN_AT_LOC, hardAt: HARD_AT_LOC, ceiling: SONAR_FREE_TIER_LOC };

function matchersFor(...patterns: string[]) {
  return patterns.map(globToRegExp);
}

describe('Sonar LOC Guard (scripts/ci/check-sonar-loc.mjs)', () => {
  describe('parseSonarProperties', () => {
    it('ignores comments and blank lines and unfolds backslash continuations', () => {
      const text = [
        '# a comment',
        '',
        'sonar.exclusions=\\',
        '  docs/**,\\',
        '  **/*.test.ts',
        '# trailing comment',
        'sonar.cpd.exclusions=**/i18n/locales/**',
      ].join('\n');
      const properties = parseSonarProperties(text);
      expect(properties['sonar.exclusions']).toBe('docs/**,**/*.test.ts');
      expect(properties['sonar.cpd.exclusions']).toBe('**/i18n/locales/**');
    });

    it('does not treat a # inside a value as a comment start', () => {
      expect(parseSonarProperties('sonar.exclusions=a#b/**')['sonar.exclusions']).toBe('a#b/**');
    });
  });

  describe('splitSonarList', () => {
    it('splits on commas and drops empty entries', () => {
      expect(splitSonarList(' docs/** , ,**/*.md ')).toEqual(['docs/**', '**/*.md']);
      expect(splitSonarList(undefined)).toEqual([]);
    });
  });

  describe('globToRegExp', () => {
    it('matches a directory tree with **', () => {
      const re = globToRegExp('src/tests/**');
      expect(re.test('src/tests/a.ts')).toBe(true);
      expect(re.test('src/tests/deep/a.ts')).toBe(true);
      expect(re.test('src/testsuite/a.ts')).toBe(false);
    });

    it('matches any depth with **/ including the root level', () => {
      const re = globToRegExp('**/*.test.ts');
      expect(re.test('a.test.ts')).toBe(true);
      expect(re.test('src/a.test.ts')).toBe(true);
      expect(re.test('src/a.test.tsx')).toBe(false);
    });

    it('keeps * inside one segment and treats dots literally', () => {
      const re = globToRegExp('src/*.ts');
      expect(re.test('src/a.ts')).toBe(true);
      expect(re.test('src/x/a.ts')).toBe(false);
      expect(globToRegExp('.github/**').test('.github/workflows/ci.yml')).toBe(true);
      expect(globToRegExp('.github/**').test('xgithub/a.yml')).toBe(false);
    });

    it('anchors patterns to the repository root', () => {
      expect(globToRegExp('dist/**').test('packages/dist/a.js')).toBe(false);
    });
  });

  describe('isExcludedFromSonar', () => {
    it('applies the exclusion patterns it is given', () => {
      const matchers = matchersFor('docs/**', '**/*.test.ts');
      expect(isExcludedFromSonar('docs/x.md', matchers)).toBe(true);
      expect(isExcludedFromSonar('src/a.test.ts', matchers)).toBe(true);
      expect(isExcludedFromSonar('src/App.tsx', matchers)).toBe(false);
    });
  });

  describe('the versioned .sonarcloud.properties', () => {
    const exclusions = () =>
      splitSonarList(
        parseSonarProperties(readFileSync(join(REPO_ROOT, '.sonarcloud.properties'), 'utf8'))[
          'sonar.exclusions'
        ],
      );

    it('declares exactly the expected source exclusions (single source of truth)', () => {
      // An exact list: removing or renaming any pattern must be a deliberate change here too.
      expect(exclusions()).toEqual([
        '.github/**',
        'docs/**',
        'design-dist/**',
        'e2e/**',
        '**/i18n/locales/**',
        'src/tests/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        'public/engine/**',
        'dist/**',
        'node_modules/**',
        'playwright-report/**',
        'test-results/**',
        'apps/design-system/src/styles/**',
        'scripts/benchmarks/**',
      ]);
    });

    it('is read by loadSonarExclusions from the repository root', () => {
      const matchers = loadSonarExclusions(REPO_ROOT);
      expect(
        isExcludedFromSonar('apps/design-system/src/styles/charter-layout.css', matchers),
      ).toBe(true);
      expect(isExcludedFromSonar('src/index.css', matchers)).toBe(false);
    });
  });

  describe('loadSonarExclusions', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('returns no matcher when the file is missing', () => {
      expect(loadSonarExclusions(dir)).toEqual([]);
    });

    it('reads sonar.exclusions from the file, not from any hard-coded list', () => {
      writeFileSync(join(dir, '.sonarcloud.properties'), 'sonar.exclusions=custom/**\n');
      const matchers = loadSonarExclusions(dir);
      expect(isExcludedFromSonar('custom/a.ts', matchers)).toBe(true);
      expect(isExcludedFromSonar('docs/a.md', matchers)).toBe(false);
    });
  });

  describe('countNloc', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('counts only non-blank, non-comment lines', () => {
      const file = join(dir, 'a.ts');
      writeFileSync(
        file,
        [
          'const a = 1;',
          '',
          '// a comment',
          '/* block',
          '   still comment */',
          'const b = 2;',
          '   ',
          '/* one-liner */',
        ].join('\n'),
      );
      expect(countNloc(file)).toBe(2);
    });
  });

  describe('collectSonarLoc', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
      writeFileSync(
        join(dir, '.sonarcloud.properties'),
        'sonar.exclusions=\\\n  src/tests/**,\\\n  **/*.test.ts,\\\n  apps/design-system/src/styles/**\n',
      );
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('counts only analyzed files and skips excluded trees', () => {
      mkdirSync(join(dir, 'src', 'tests'), { recursive: true });
      mkdirSync(join(dir, 'apps', 'design-system', 'src', 'styles'), { recursive: true });
      mkdirSync(join(dir, 'docs'), { recursive: true });
      mkdirSync(join(dir, 'scripts'), { recursive: true });
      mkdirSync(join(dir, 'node_modules', 'pkg'), { recursive: true });
      writeFileSync(join(dir, 'src', 'a.ts'), 'const a = 1;\nconst b = 2;\n');
      writeFileSync(join(dir, 'src', 'a.test.ts'), 'const t = 1;\n');
      writeFileSync(join(dir, 'src', 'tests', 'b.ts'), 'const b = 1;\n');
      writeFileSync(
        join(dir, 'apps', 'design-system', 'src', 'styles', 'c.css'),
        'a{}\nb{}\nc{}\n',
      );
      writeFileSync(join(dir, 'docs', 'd.ts'), 'var d = 1;\n');
      writeFileSync(join(dir, 'scripts', 'types.d.mts'), 'export {};\n');
      writeFileSync(join(dir, 'node_modules', 'pkg', 'e.js'), 'var e = 1;\n');
      writeFileSync(join(dir, 'README.md'), '# readme\n');

      expect(collectSonarLoc(dir)).toEqual([
        { rel: 'docs/d.ts', nloc: 1 },
        { rel: 'scripts/types.d.mts', nloc: 1 },
        { rel: 'src/a.ts', nloc: 2 },
      ]);
    });
  });

  describe('buildLocSummaryMarkdown', () => {
    it('reports a comfortable margin below the warning threshold', () => {
      const md = buildLocSummaryMarkdown(40_000, OPTS);
      expect(md).toContain('40000');
      expect(md).toContain('✅');
    });

    it('warns when the margin shrinks below the warning threshold', () => {
      expect(buildLocSummaryMarkdown(WARN_AT_LOC, OPTS)).toContain('🟡');
    });

    it('announces an imminent overflow at 49 500 without claiming a refusal yet', () => {
      const md = buildLocSummaryMarkdown(HARD_AT_LOC, OPTS);
      expect(md).toContain('Dépassement imminent');
      expect(md).not.toContain('Plafond dépassé');
      expect(md).not.toContain('analyse Sonar refusée');
    });

    it('announces the refusal only above the ceiling', () => {
      const md = buildLocSummaryMarkdown(SONAR_FREE_TIER_LOC + 1, OPTS);
      expect(md).toContain('Plafond dépassé');
      expect(md).toContain('refuse');
    });

    it('says the perimeter was not measured, never a comfortable margin', () => {
      const md = buildLocSummaryMarkdown(null, { ...OPTS, error: 'ENOENT' });
      expect(md).toContain('Périmètre non mesuré');
      expect(md).toContain('ENOENT');
      expect(md).not.toContain('Marge confortable');
    });
  });

  describe('buildLocAnnotation', () => {
    it('emits nothing below the warning threshold', () => {
      expect(buildLocAnnotation(WARN_AT_LOC - 1, OPTS)).toBeNull();
    });

    it('emits a warning from the warning threshold up to the hard threshold', () => {
      expect(buildLocAnnotation(WARN_AT_LOC, OPTS)).toStartWith('::warning title=');
      expect(buildLocAnnotation(HARD_AT_LOC - 1, OPTS)).toStartWith('::warning title=');
    });

    it('emits an error from the hard threshold on, and says so when above the ceiling', () => {
      const imminent = buildLocAnnotation(HARD_AT_LOC, OPTS) ?? '';
      expect(imminent).toStartWith('::error title=');
      expect(imminent).toContain('dépassement imminent');
      const above = buildLocAnnotation(SONAR_FREE_TIER_LOC + 1, OPTS) ?? '';
      expect(above).toStartWith('::error title=');
      expect(above).toContain('sera refusée');
    });

    it('signals an unmeasured perimeter as a warning, not as a green result', () => {
      const annotation = buildLocAnnotation(null, { ...OPTS, error: 'boom' }) ?? '';
      expect(annotation).toStartWith('::warning title=');
      expect(annotation).toContain('non mesuré');
    });

    it('escapes the message so a line break cannot corrupt the command', () => {
      expect(escapeWorkflowCommand('a%b\nc\rd')).toBe('a%25b%0Ac%0Dd');
      expect(escapeWorkflowCommand('x, y: z', true)).toBe('x%2C y%3A z');
    });
  });

  describe('runSonarLocCheck', () => {
    let dir: string;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'sonar-loc-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('returns the measured total', () => {
      writeFileSync(join(dir, 'a.ts'), 'const a = 1;\n');
      expect(runSonarLocCheck(dir, undefined)).toBe(1);
    });

    it('writes the step summary when a summary path is given', () => {
      writeFileSync(join(dir, 'a.ts'), 'const a = 1;\n');
      const summary = join(dir, 'summary.md');
      runSonarLocCheck(dir, summary);
      expect(readFileSync(summary, 'utf8')).toContain('Périmètre SonarCloud');
    });

    it('returns null, instead of a green zero, when the measurement fails', () => {
      expect(runSonarLocCheck('/nonexistent-sonar-loc-root', undefined)).toBeNull();
    });
  });
});
