#!/usr/bin/env bun
/**
 * Generates a GitHub Actions Step Summary markdown report and enforces global
 * coverage thresholds from Bun's `coverage/lcov.info`.
 *
 * Bun 1.5.0 emits `LF`/`LH` (lines) and `FNF`/`FNH` (functions) only; `statements`
 * and `branches` are tracked under `oven-sh/bun#7100` (see `docs/reference/dette-technique.md`,
 * TD-002).
 */
import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Global coverage floors preserved from the former Vitest v8 configuration. */
export const COVERAGE_THRESHOLDS = {
  lines: 88,
  functions: 81,
};

/**
 * Formats a percentage value with an indicator badge.
 *
 * @param pct - Coverage percentage between 0 and 100.
 * @returns Formatted markdown string with emoji and bold percentage.
 */
export function formatPercentageBadge(pct) {
  if (pct >= 80) return `🟢 **${pct}%**`;
  if (pct >= 50) return `🟡 **${pct}%**`;
  return `🔴 **${pct}%**`;
}

function toMetric(covered, total) {
  const pct = Math.floor((covered * 10000) / total) / 100;
  return { covered, total, pct };
}

const NON_NEGATIVE_INTEGER = /^\d+$/;

function parseLcovCounter(rawValue) {
  if (!NON_NEGATIVE_INTEGER.test(rawValue)) return null;
  const value = Number.parseInt(rawValue, 10);
  return Number.isSafeInteger(value) ? value : null;
}

function emptyRecord() {
  return {
    linesTotal: null,
    linesCovered: null,
    functionsTotal: null,
    functionsCovered: null,
  };
}

/**
 * Aggregates `LF`/`LH` (lines) and `FNF`/`FNH` (functions) counters across all
 * records in an LCOV report, validating each `SF:` → `end_of_record` block.
 *
 * @param lcovContent - Raw UTF-8 contents of `lcov.info`.
 * @returns Aggregated totals, or `null` when no `SF:` record is found, a counter
 * is malformed/negative/non-safe/duplicated, a record is unclosed, totals are
 * zero, or covered exceeds total in any record.
 */
export function parseLcovTotals(lcovContent) {
  let hasRecord = false;
  let current = null;
  let linesTotal = 0;
  let linesCovered = 0;
  let functionsTotal = 0;
  let functionsCovered = 0;

  const counterFields = [
    ['LF:', 'linesTotal'],
    ['LH:', 'linesCovered'],
    ['FNF:', 'functionsTotal'],
    ['FNH:', 'functionsCovered'],
  ];

  for (const rawLine of lcovContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.length === 0) continue;

    if (line.startsWith('SF:')) {
      if (current !== null) return null;
      hasRecord = true;
      current = emptyRecord();
      continue;
    }

    if (line === 'end_of_record') {
      if (current === null) return null;
      if (
        (current.linesTotal === null) !== (current.linesCovered === null) ||
        (current.functionsTotal === null) !== (current.functionsCovered === null)
      ) {
        return null;
      }
      const recLinesTotal = current.linesTotal ?? 0;
      const recLinesCovered = current.linesCovered ?? 0;
      const recFunctionsTotal = current.functionsTotal ?? 0;
      const recFunctionsCovered = current.functionsCovered ?? 0;
      if (recLinesCovered > recLinesTotal || recFunctionsCovered > recFunctionsTotal) {
        return null;
      }
      linesTotal += recLinesTotal;
      linesCovered += recLinesCovered;
      functionsTotal += recFunctionsTotal;
      functionsCovered += recFunctionsCovered;
      current = null;
      continue;
    }

    for (const [prefix, field] of counterFields) {
      if (!line.startsWith(prefix)) continue;
      if (current === null || current[field] !== null) return null;
      const value = parseLcovCounter(line.slice(prefix.length));
      if (value === null) return null;
      current[field] = value;
      break;
    }
  }

  if (current !== null || !hasRecord || linesTotal === 0 || functionsTotal === 0) {
    return null;
  }

  return {
    lines: toMetric(linesCovered, linesTotal),
    functions: toMetric(functionsCovered, functionsTotal),
  };
}

/**
 * Checks aggregated coverage metrics against the configured global floors.
 *
 * Uses raw `covered / total` ratios when available so values like `87.995%`
 * cannot be rounded up past an `88%` floor.
 *
 * @param total - Object containing `lines` and `functions` metric objects.
 * @param thresholds - Minimum percentages required for each metric.
 * @returns List of human-readable failure messages (empty when passing).
 */
export function checkCoverageThresholds(total, thresholds = COVERAGE_THRESHOLDS) {
  const failures = [];
  const linesPct = total.lines.total > 0 ? (total.lines.covered / total.lines.total) * 100 : 0;
  const functionsPct =
    total.functions.total > 0 ? (total.functions.covered / total.functions.total) * 100 : 0;
  if (total.lines.covered * 100 < thresholds.lines * total.lines.total) {
    failures.push(
      `Lignes : ${linesPct.toFixed(3)}% (${total.lines.covered} / ${total.lines.total}) < seuil ${thresholds.lines}%`,
    );
  }
  if (total.functions.covered * 100 < thresholds.functions * total.functions.total) {
    failures.push(
      `Fonctions : ${functionsPct.toFixed(3)}% (${total.functions.covered} / ${total.functions.total}) < seuil ${thresholds.functions}%`,
    );
  }
  return failures;
}

/**
 * Builds the markdown summary string from aggregated LCOV coverage totals.
 *
 * @param total - Coverage total object containing `lines` and `functions`.
 * @param failures - Optional list of threshold failures.
 * @returns Formatted markdown table string.
 */
export function buildCoverageSummaryMarkdown(total, failures = []) {
  const lines = [
    '## 📊 Couverture des Tests (`bun test`)',
    '',
    '| Métrique | Couvert / Total | Pourcentage |',
    '| :--- | :--- | :--- |',
    `| **Lignes** | ${total.lines.covered} / ${total.lines.total} | ${formatPercentageBadge(total.lines.pct)} |`,
    `| **Fonctions** | ${total.functions.covered} / ${total.functions.total} | ${formatPercentageBadge(total.functions.pct)} |`,
    '',
  ];

  if (failures.length > 0) {
    lines.push('### ❌ Seuils de couverture non atteints', '');
    for (const failure of failures) {
      lines.push(`- ${failure}`);
    }
    lines.push('');
  }

  lines.push(
    '*Rapport généré automatiquement depuis `coverage/lcov.info` (`bun test`). Les métriques `statements` et `branches` sont temporairement absentes (suivi : `oven-sh/bun#7100`).*',
    '',
  );

  return lines.join('\n');
}

/**
 * Reads `lcov.info`, writes the markdown summary (to `GITHUB_STEP_SUMMARY` or
 * stdout), and checks global coverage thresholds.
 *
 * @param lcovFilePath - Absolute or relative path to `lcov.info`.
 * @param outputStepSummaryPath - Destination path from `process.env.GITHUB_STEP_SUMMARY`.
 * @param thresholds - Global minimum percentages to enforce.
 * @returns `true` if the file was parsed and all thresholds passed, `false` otherwise.
 */
export function runCoverageSummary(
  lcovFilePath,
  outputStepSummaryPath,
  thresholds = COVERAGE_THRESHOLDS,
) {
  if (!existsSync(lcovFilePath)) {
    console.log(`[coverage-summary] Aucun fichier trouvé à : ${lcovFilePath}`);
    return false;
  }

  try {
    const raw = readFileSync(lcovFilePath, 'utf8');
    const total = parseLcovTotals(raw);
    if (!total) {
      console.warn('[coverage-summary] Fichier lcov.info invalide ou vide.');
      return false;
    }

    const failures = checkCoverageThresholds(total, thresholds);
    const markdown = buildCoverageSummaryMarkdown(total, failures);

    if (outputStepSummaryPath) {
      appendFileSync(outputStepSummaryPath, markdown, 'utf8');
      console.log('[coverage-summary] Rapport ajouté avec succès à GITHUB_STEP_SUMMARY.');
    } else {
      console.log(markdown);
    }

    if (failures.length > 0) {
      for (const failure of failures) {
        console.error(`[coverage-summary] Seuil non atteint — ${failure}`);
      }
      return false;
    }

    return true;
  } catch (error) {
    console.error('[coverage-summary] Erreur lors de la génération du rapport :', error);
    return false;
  }
}

// Execute when run as CLI
if (import.meta.main) {
  const defaultLcovPath = resolve(process.cwd(), 'coverage/lcov.info');
  const ok = runCoverageSummary(defaultLcovPath, process.env.GITHUB_STEP_SUMMARY);
  if (!ok) process.exitCode = 1;
}
