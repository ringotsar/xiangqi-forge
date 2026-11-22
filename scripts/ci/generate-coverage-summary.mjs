#!/usr/bin/env node
/**
 * Generates a GitHub Actions Step Summary markdown report from Vitest coverage-summary.json.
 */
import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Formats a percentage value with an indicator badge.
 *
 * @param pct - Coverage percentage between 0 and 100
 * @returns Formatted markdown string with emoji and bold percentage
 */
export function formatPercentageBadge(pct) {
  if (pct >= 80) return `🟢 **${pct}%**`;
  if (pct >= 50) return `🟡 **${pct}%**`;
  return `🔴 **${pct}%**`;
}

/**
 * Builds the markdown summary string from raw total coverage data.
 *
 * @param total - Vitest coverage total object containing lines, statements, functions, branches
 * @returns Formatted markdown table string
 */
export function buildCoverageSummaryMarkdown(total) {
  return [
    '## 📊 Couverture des Tests Vitest',
    '',
    '| Métrique | Couvert / Total | Pourcentage |',
    '| :--- | :--- | :--- |',
    `| **Lignes** | ${total.lines.covered} / ${total.lines.total} | ${formatPercentageBadge(total.lines.pct)} |`,
    `| **Instructions** | ${total.statements.covered} / ${total.statements.total} | ${formatPercentageBadge(total.statements.pct)} |`,
    `| **Fonctions** | ${total.functions.covered} / ${total.functions.total} | ${formatPercentageBadge(total.functions.pct)} |`,
    `| **Branches** | ${total.branches.covered} / ${total.branches.total} | ${formatPercentageBadge(total.branches.pct)} |`,
    '',
    '*Rapport généré automatiquement par Vitest v8.*',
    '',
  ].join('\n');
}

/**
 * Main execution function reading the file and writing to GITHUB_STEP_SUMMARY.
 *
 * @param summaryFilePath - Absolute or relative path to coverage-summary.json
 * @param outputStepSummaryPath - Destination path from process.env.GITHUB_STEP_SUMMARY
 * @returns True if report was generated and written/printed, false otherwise
 */
export function runCoverageSummary(summaryFilePath, outputStepSummaryPath) {
  if (!existsSync(summaryFilePath)) {
    console.log(`[coverage-summary] Aucun fichier trouvé à : ${summaryFilePath}`);
    return false;
  }

  try {
    const raw = readFileSync(summaryFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.total) {
      console.warn('[coverage-summary] Structure JSON de couverture invalide.');
      return false;
    }

    const markdown = buildCoverageSummaryMarkdown(parsed.total);

    if (outputStepSummaryPath) {
      appendFileSync(outputStepSummaryPath, markdown, 'utf8');
      console.log('[coverage-summary] Rapport ajouté avec succès à GITHUB_STEP_SUMMARY.');
    } else {
      console.log(markdown);
    }

    return true;
  } catch (error) {
    console.error('[coverage-summary] Erreur lors de la génération du rapport :', error);
    return false;
  }
}

// Execute when run as CLI
const isDirectExecution =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isDirectExecution || process.env.NODE_ENV !== 'test') {
  const defaultSummaryPath = resolve(process.cwd(), 'coverage/coverage-summary.json');
  runCoverageSummary(defaultSummaryPath, process.env.GITHUB_STEP_SUMMARY);
}
