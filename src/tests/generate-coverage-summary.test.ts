/**
 * Unit tests for scripts/ci/generate-coverage-summary.mjs.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import {
  COVERAGE_THRESHOLDS,
  formatPercentageBadge,
  parseLcovTotals,
  checkCoverageThresholds,
  buildCoverageSummaryMarkdown,
  runCoverageSummary,
} from '../../scripts/ci/generate-coverage-summary.mjs';

const SAMPLE_LCOV = [
  'TN:',
  'SF:src/a.ts',
  'FNF:10',
  'FNH:9',
  'LF:100',
  'LH:90',
  'end_of_record',
  'SF:src/b.ts',
  'FNF:10',
  'FNH:8',
  'LF:100',
  'LH:88',
  'end_of_record',
].join('\n');

describe('Coverage Summary Generator (scripts/ci/generate-coverage-summary.mjs)', () => {
  describe('formatPercentageBadge', () => {
    it('returns green badge for >= 80%', () => {
      expect(formatPercentageBadge(85)).toBe('🟢 **85%**');
      expect(formatPercentageBadge(80)).toBe('🟢 **80%**');
      expect(formatPercentageBadge(100)).toBe('🟢 **100%**');
    });

    it('returns yellow badge for 50% to 79.9%', () => {
      expect(formatPercentageBadge(79.9)).toBe('🟡 **79.9%**');
      expect(formatPercentageBadge(50)).toBe('🟡 **50%**');
    });

    it('returns red badge for < 50%', () => {
      expect(formatPercentageBadge(49.9)).toBe('🔴 **49.9%**');
      expect(formatPercentageBadge(0)).toBe('🔴 **0%**');
    });
  });

  describe('parseLcovTotals', () => {
    it('aggregates LF/LH and FNF/FNH counters across records', () => {
      expect(parseLcovTotals(SAMPLE_LCOV)).toEqual({
        lines: { covered: 178, total: 200, pct: 89 },
        functions: { covered: 17, total: 20, pct: 85 },
      });
    });

    it('returns null when no SF record is present', () => {
      expect(parseLcovTotals('TN:\n')).toBeNull();
    });

    it('returns null when LF or FNF totals are zero', () => {
      expect(parseLcovTotals('SF:src/a.ts\nFNF:0\nFNH:0\nLF:0\nLH:0\nend_of_record\n')).toBeNull();
      expect(parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:0\nLH:0\nend_of_record\n')).toBeNull();
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:0\nFNH:0\nLF:10\nLH:10\nend_of_record\n'),
      ).toBeNull();
    });

    it('returns null for malformed, negative, or inconsistent counters', () => {
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:12abc\nLH:10\nend_of_record\n'),
      ).toBeNull();
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:-10\nLH:0\nend_of_record\n'),
      ).toBeNull();
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:10\nLH:11\nend_of_record\n'),
      ).toBeNull();
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:6\nLF:10\nLH:10\nend_of_record\n'),
      ).toBeNull();
      // Compensating records must not hide an invalid record.
      expect(
        parseLcovTotals(
          'SF:src/a.ts\nFNF:5\nFNH:5\nLF:10\nLH:15\nend_of_record\nSF:src/b.ts\nFNF:5\nFNH:5\nLF:10\nLH:0\nend_of_record\n',
        ),
      ).toBeNull();
      // Duplicate counters inside one record, incomplete pairs, and unclosed records must be rejected.
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:10\nLF:20\nLH:10\nend_of_record\n'),
      ).toBeNull();
      expect(parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:10\nend_of_record\n')).toBeNull();
      expect(parseLcovTotals('SF:src/a.ts\nFNF:5\nLF:10\nLH:10\nend_of_record\n')).toBeNull();
      expect(parseLcovTotals('SF:src/a.ts\nFNF:5\nFNH:5\nLF:10\nLH:5\n')).toBeNull();
    });

    it('does not suffer from IEEE-754 downward drift on exact ratios like 57 / 100', () => {
      expect(
        parseLcovTotals('SF:src/a.ts\nFNF:100\nFNH:57\nLF:100\nLH:57\nend_of_record\n'),
      ).toEqual({
        lines: { covered: 57, total: 100, pct: 57 },
        functions: { covered: 57, total: 100, pct: 57 },
      });
      expect(
        checkCoverageThresholds(
          {
            lines: { covered: 57, total: 100, pct: 57 },
            functions: { covered: 57, total: 100, pct: 57 },
          },
          { lines: 57, functions: 57 },
        ),
      ).toEqual([]);
    });

    it('parses CRLF line endings cleanly', () => {
      const crlf = SAMPLE_LCOV.replaceAll('\n', '\r\n');
      expect(parseLcovTotals(crlf)).toEqual({
        lines: { covered: 178, total: 200, pct: 89 },
        functions: { covered: 17, total: 20, pct: 85 },
      });
    });
  });

  describe('checkCoverageThresholds', () => {
    it('returns no failures when all global floors are met', () => {
      expect(
        checkCoverageThresholds(
          {
            lines: { covered: 88, total: 100, pct: 88 },
            functions: { covered: 81, total: 100, pct: 81 },
          },
          COVERAGE_THRESHOLDS,
        ),
      ).toEqual([]);
    });

    it('does not round a value just below the floor up to passing', () => {
      const failures = checkCoverageThresholds(
        {
          lines: { covered: 17599, total: 20000, pct: 88 },
          functions: { covered: 81, total: 100, pct: 81 },
        },
        COVERAGE_THRESHOLDS,
      );
      expect(failures).toHaveLength(1);
      expect(failures[0]).toContain('87.995% (17599 / 20000) < seuil 88%');
    });

    it('reports metrics below their global floors', () => {
      const failures = checkCoverageThresholds(
        {
          lines: { covered: 80, total: 100, pct: 80 },
          functions: { covered: 75, total: 100, pct: 75 },
        },
        COVERAGE_THRESHOLDS,
      );
      expect(failures).toHaveLength(2);
      expect(failures[0]).toContain('Lignes');
      expect(failures[1]).toContain('Fonctions');
    });
  });

  describe('buildCoverageSummaryMarkdown', () => {
    it('builds a formatted markdown table with lines and functions', () => {
      const markdown = buildCoverageSummaryMarkdown({
        lines: { total: 100, covered: 90, pct: 90 },
        functions: { total: 50, covered: 30, pct: 60 },
      });

      expect(markdown).toContain('## 📊 Couverture des Tests (`bun test`)');
      expect(markdown).toContain('| **Lignes** | 90 / 100 | 🟢 **90%** |');
      expect(markdown).toContain('| **Fonctions** | 30 / 50 | 🟡 **60%** |');
      expect(markdown).toContain('oven-sh/bun#7100');
    });
  });

  describe('runCoverageSummary', () => {
    let tempDir = '';
    let tempLcovPath = '';
    let tempOutputPath = '';

    beforeEach(() => {
      tempDir = mkdtempSync(join(tmpdir(), 'xiangqi-cov-summary-'));
      tempLcovPath = resolve(tempDir, 'lcov.info');
      tempOutputPath = resolve(tempDir, 'step-summary.md');
      vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      if (tempDir) rmSync(tempDir, { recursive: true, force: true });
      vi.restoreAllMocks();
    });

    it('returns false and logs when lcov file does not exist', () => {
      const result = runCoverageSummary('/path/that/does/not/exist.info', undefined);
      expect(result).toBe(false);
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Aucun fichier trouvé'));
    });

    it('returns false when lcov content has no SF record', () => {
      writeFileSync(tempLcovPath, 'TN:\n', 'utf8');
      const result = runCoverageSummary(tempLcovPath, undefined);
      expect(result).toBe(false);
      expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('invalide'));
    });

    it('appends markdown summary and returns true when thresholds pass', () => {
      writeFileSync(tempLcovPath, SAMPLE_LCOV, 'utf8');

      const result = runCoverageSummary(tempLcovPath, tempOutputPath);
      expect(result).toBe(true);
      expect(existsSync(tempOutputPath)).toBe(true);

      const written = readFileSync(tempOutputPath, 'utf8');
      expect(written).toContain('## 📊 Couverture des Tests (`bun test`)');
      expect(written).toContain('89%');
      expect(written).toContain('85%');
    });

    it('writes summary and returns false when a global threshold is missed', () => {
      writeFileSync(
        tempLcovPath,
        'SF:src/a.ts\nFNF:10\nFNH:5\nLF:100\nLH:70\nend_of_record\n',
        'utf8',
      );

      const result = runCoverageSummary(tempLcovPath, tempOutputPath);
      expect(result).toBe(false);
      expect(console.error).toHaveBeenCalled();
      expect(readFileSync(tempOutputPath, 'utf8')).toContain('Seuils de couverture non atteints');
    });

    it('respects custom thresholds passed to runCoverageSummary', () => {
      writeFileSync(tempLcovPath, SAMPLE_LCOV, 'utf8');
      expect(runCoverageSummary(tempLcovPath, undefined, { lines: 95, functions: 80 })).toBe(false);
      expect(runCoverageSummary(tempLcovPath, undefined, { lines: 80, functions: 80 })).toBe(true);
    });
  });
});
