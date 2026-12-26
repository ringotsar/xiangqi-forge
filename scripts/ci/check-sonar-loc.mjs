#!/usr/bin/env bun
/**
 * Non-blocking guard that estimates the SonarCloud LOC count for the analyzed perimeter and warns
 * when it approaches the 50 000-line free-tier ceiling.
 *
 * The exclusions are read from `.sonarcloud.properties` (`sonar.exclusions`), the single source of
 * truth; this script holds no copy of them. Sonar refuses the analysis when the ceiling is crossed,
 * so this guard reports the breach in review, before Sonar runs.
 *
 * The estimate counts non-blank, non-comment lines (NLOC) of the languages listed in
 * {@link COUNTED_EXTENSIONS}, across the repository minus the exclusions. It is calibrated on the
 * repository at the time of writing (about 0.3 % from Sonar's own count) and is not Sonar's
 * algorithm.
 *
 * Assumptions to confirm on the first analysis of `main`:
 * - JSON, YAML, TOML and Markdown are not counted. Sonar does not count them as code here, which is
 *   the reading that matches the measured count; if it does not, the estimate will read low.
 * - Test files are excluded by the patterns of `.sonarcloud.properties` only.
 *
 * A measurement failure is never reported as a green result: the step summary and the annotation
 * say the perimeter was not measured. The script never fails the run (exit code 0): the workflow
 * step also uses `continue-on-error`.
 *
 * @packageDocumentation
 */
import { readdirSync, readFileSync, statSync, appendFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Free-tier hard ceiling for private projects on SonarQube Cloud. */
export const SONAR_FREE_TIER_LOC = 50_000;

/** Start a yellow warning once the margin under the ceiling drops below this. */
export const WARN_AT_LOC = 47_000;

/** Red, imminent-breach alert: the next real lines will likely be refused. */
export const HARD_AT_LOC = 49_500;

/** Name of the versioned Sonar configuration read at the repository root. */
export const SONAR_PROPERTIES_FILE = '.sonarcloud.properties';

/** Languages Automatic Analysis counts toward LOC, by file extension. */
const COUNTED_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.mts',
  '.cts',
  '.cjs',
  '.jsx',
  '.css',
  '.scss',
  '.less',
  '.html',
  '.htm',
  '.py',
  '.sh',
  '.bash',
]);

/**
 * Directories never descended into, for speed: hidden directories and `node_modules`. Both are
 * outside the analyzed perimeter in any case, even when `.sonarcloud.properties` does not list them.
 */
const PRUNED_DIRECTORIES = new Set(['node_modules', '.git']);

/**
 * Parses a Java-style `.properties` text: `#` comments, `key=value`, and `\` line continuations.
 *
 * @param text - Raw file content.
 * @returns {Record<string, string>} A map from key to its unfolded value.
 */
export function parseSonarProperties(text) {
  const logical = [];
  let pending = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (pending === null && (line === '' || line.startsWith('#'))) continue;
    if (line.endsWith('\\')) {
      pending = (pending ?? '') + line.slice(0, -1);
      continue;
    }
    logical.push((pending ?? '') + line);
    pending = null;
  }
  if (pending !== null) logical.push(pending);

  /** @type {Record<string, string>} */
  const properties = {};
  for (const entry of logical) {
    const separator = entry.indexOf('=');
    if (separator === -1) continue;
    properties[entry.slice(0, separator).trim()] = entry.slice(separator + 1).trim();
  }
  return properties;
}

/**
 * Splits a comma-separated Sonar list value into its non-empty patterns.
 *
 * @param value - Raw value, e.g. `docs/**, **\/*.test.ts`.
 * @returns The trimmed patterns.
 */
export function splitSonarList(value) {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Converts a Sonar path-matching pattern into an anchored regular expression.
 * `**` matches any number of segments (`**\/` also matches none), `*` matches within one segment,
 * `?` matches one character. Every other character is literal.
 *
 * @param pattern - Sonar pattern relative to the repository root.
 * @returns A regular expression matching the whole relative path.
 */
export function globToRegExp(pattern) {
  let source = '';
  let index = 0;
  while (index < pattern.length) {
    if (pattern.startsWith('**/', index)) {
      source += '(?:.*/)?';
      index += 3;
    } else if (pattern.startsWith('**', index)) {
      source += '.*';
      index += 2;
    } else if (pattern[index] === '*') {
      source += '[^/]*';
      index += 1;
    } else if (pattern[index] === '?') {
      source += '[^/]';
      index += 1;
    } else {
      source += pattern[index].replace(/[.+^${}()|[\]\\]/g, '\\$&');
      index += 1;
    }
  }
  return new RegExp(`^${source}$`);
}

/**
 * Reads `sonar.exclusions` from `.sonarcloud.properties` under `root`.
 * A missing file yields no exclusions, so the estimate errs high rather than low.
 *
 * @param root - Repository root.
 * @returns Compiled matchers, one per exclusion pattern.
 */
export function loadSonarExclusions(root) {
  const file = join(root, SONAR_PROPERTIES_FILE);
  if (!existsSync(file)) {
    console.warn(`[sonar-loc] ${SONAR_PROPERTIES_FILE} introuvable : aucune exclusion appliquée.`);
    return [];
  }
  const properties = parseSonarProperties(readFileSync(file, 'utf8'));
  return splitSonarList(properties['sonar.exclusions']).map(globToRegExp);
}

/**
 * Whether a repository-relative path falls outside the Sonar analysis scope.
 *
 * @param relPath - Path relative to the repository root, with `/` separators.
 * @param matchers - Compiled exclusion matchers from {@link loadSonarExclusions}.
 */
export function isExcludedFromSonar(relPath, matchers) {
  return matchers.some((matcher) => matcher.test(relPath));
}

/**
 * Counts non-blank, non-comment lines (NLOC) in a source file.
 *
 * Known limits, all accepted for this repository:
 * - a line holding code after a block comment closes (`*\/ code`) or code before one opens
 *   (`code /* ... *\/`) is not counted;
 * - `#` comments (Python, shell) and `<!-- -->` comments (HTML) are counted as code.
 */
export function countNloc(filePath) {
  let nloc = 0;
  let inBlockComment = false;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split('\n')) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) continue;
    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      continue;
    }
    if (trimmed.startsWith('//')) continue;
    nloc += 1;
  }
  return nloc;
}

/**
 * Recursively collects the NLOC of every analyzed file under `root`.
 *
 * @param root - Repository root to scan.
 * @param matchers - Exclusion matchers; defaults to those of `.sonarcloud.properties`.
 * @returns One entry per analyzed file: its relative path and NLOC.
 */
export function collectSonarLoc(root, matchers = loadSonarExclusions(root)) {
  const files = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir)) {
      if (entry.startsWith('.') || PRUNED_DIRECTORIES.has(entry)) continue;
      const abs = join(dir, entry);
      if (statSync(abs).isDirectory()) {
        visit(abs);
        continue;
      }
      const dot = entry.lastIndexOf('.');
      if (dot === -1 || !COUNTED_EXTENSIONS.has(entry.slice(dot))) continue;
      const rel = relative(root, abs).split('\\').join('/');
      if (isExcludedFromSonar(rel, matchers)) continue;
      files.push({ rel, nloc: countNloc(abs) });
    }
  };
  visit(root);
  // `readdirSync` order is filesystem-defined: sort so the report is reproducible.
  return files.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}

/**
 * Builds the GitHub step-summary markdown for the guard.
 *
 * @param total - Estimated NLOC of the perimeter, or `null` when it could not be measured.
 * @param {{ warnAt: number, hardAt: number, ceiling: number, error?: string }} thresholds - Warning, hard-alert and ceiling values, and the measurement error if any.
 */
export function buildLocSummaryMarkdown(total, { warnAt, hardAt, ceiling, error }) {
  const lines = ['## 📏 Périmètre SonarCloud (estimation LOC)', ''];
  if (total === null) {
    lines.push(
      '| Métrique | Valeur |',
      '| :--- | :--- |',
      '| **LOC estimées** | non mesurées |',
      `| **Plafond plan gratuit** | ${ceiling} |`,
      '',
      '### ⚠️ Périmètre non mesuré',
      `La mesure a échoué (${error ?? 'erreur inconnue'}). Le périmètre n'est pas contrôlé à cette exécution : consultez l'étape dans les logs.`,
    );
  } else {
    lines.push(
      '| Métrique | Valeur |',
      '| :--- | :--- |',
      `| **LOC estimées** | ${total} |`,
      `| **Plafond plan gratuit** | ${ceiling} |`,
      `| **Marge restante** | ${ceiling - total} |`,
      '',
    );
    if (total >= ceiling) {
      lines.push(
        '### 🔴 Plafond dépassé : analyse Sonar refusée',
        `Le périmètre atteint ${total} LOC, au-delà du plafond de ${ceiling}. SonarCloud refuse l'analyse (« *reach the maximum allowed lines limit* »). Ajoutez des exclusions dans \`${SONAR_PROPERTIES_FILE}\`.`,
      );
    } else if (total >= hardAt) {
      lines.push(
        '### 🔴 Dépassement imminent',
        `Le périmètre atteint ${total} LOC, à ${ceiling - total} LOC du plafond de ${ceiling}. Au-delà de ${ceiling} LOC, SonarCloud refusera l'analyse. Ajoutez des exclusions dans \`${SONAR_PROPERTIES_FILE}\` dès maintenant.`,
      );
    } else if (total >= warnAt) {
      lines.push(
        '### 🟡 Alerte : marge réduite',
        `Le périmètre approche le plafond (${total} / ${ceiling} LOC, marge ${ceiling - total}). Augmentez les exclusions dans \`${SONAR_PROPERTIES_FILE}\` ou supprimez du code mort pour conserver une marge sûre.`,
      );
    } else {
      lines.push('✅ Marge confortable sous le plafond du plan gratuit.');
    }
  }
  lines.push(
    '',
    `*Estimation NLOC locale (hors lignes vides et commentaires), fondée sur \`${SONAR_PROPERTIES_FILE}\`.*`,
    '',
  );
  return lines.join('\n');
}

/**
 * Escapes a value for a GitHub workflow command (`::warning::`, `::error::`).
 * Without it, a `%`, a line break or a `,` / `:` in a title would corrupt the annotation.
 *
 * @param value - Raw text.
 * @param isProperty - Whether the text is a property (title) rather than the message.
 */
export function escapeWorkflowCommand(value, isProperty = false) {
  const escaped = String(value)
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
  return isProperty ? escaped.replaceAll(':', '%3A').replaceAll(',', '%2C') : escaped;
}

/**
 * Builds the GitHub annotation for the LOC estimate, or `null` below the warning threshold.
 * An annotation appears on the workflow run and on the pull request checks; it never fails the job.
 *
 * @param total - Estimated NLOC, or `null` when the perimeter could not be measured.
 * @param {{ warnAt: number, hardAt: number, ceiling: number, error?: string }} thresholds - Warning, hard-alert and ceiling values, and the measurement error if any.
 * @returns A `::warning::` or `::error::` line, or `null`.
 */
export function buildLocAnnotation(total, { warnAt, hardAt, ceiling, error }) {
  const title = escapeWorkflowCommand('Périmètre SonarCloud', true);
  if (total === null) {
    const message = escapeWorkflowCommand(
      `Périmètre non mesuré (${error ?? 'erreur inconnue'}). Consultez l'étape dans les logs.`,
    );
    return `::warning title=${title}::${message}`;
  }
  if (total >= ceiling) {
    const message = escapeWorkflowCommand(
      `${total} LOC estimées, au-delà du plafond de ${ceiling}. L'analyse Sonar sera refusée. Ajoutez des exclusions dans ${SONAR_PROPERTIES_FILE}.`,
    );
    return `::error title=${title}::${message}`;
  }
  if (total >= hardAt) {
    const message = escapeWorkflowCommand(
      `${total} LOC estimées : dépassement imminent, ${ceiling - total} LOC avant le plafond de ${ceiling}.`,
    );
    return `::error title=${title}::${message}`;
  }
  if (total >= warnAt) {
    const message = escapeWorkflowCommand(
      `${total} LOC estimées sur ${ceiling} du plan gratuit (marge ${ceiling - total}). Surveillez le périmètre dans ${SONAR_PROPERTIES_FILE}.`,
    );
    return `::warning title=${title}::${message}`;
  }
  return null;
}

/**
 * Counts the Sonar perimeter LOC and reports it (console, step summary, annotation).
 * Never throws and never fails the run: a measurement failure is reported as such.
 *
 * @param root - Repository root to scan.
 * @param summaryPath - Destination from `process.env.GITHUB_STEP_SUMMARY` (optional).
 * @returns The estimated NLOC, or `null` when the measurement failed.
 */
export function runSonarLocCheck(root = process.cwd(), summaryPath = process.env.GITHUB_STEP_SUMMARY) {
  let total = null;
  let error;
  try {
    total = collectSonarLoc(root).reduce((sum, file) => sum + file.nloc, 0);
  } catch (caught) {
    error = caught instanceof Error ? caught.message : String(caught);
    console.warn(`[sonar-loc] Impossible de mesurer le périmètre : ${error}`);
  }

  const thresholds = {
    warnAt: WARN_AT_LOC,
    hardAt: HARD_AT_LOC,
    ceiling: SONAR_FREE_TIER_LOC,
    error,
  };
  if (total === null) {
    console.log('⚠️ Sonar LOC estimate: non mesurée');
  } else {
    const level = total >= HARD_AT_LOC ? '🔴' : total >= WARN_AT_LOC ? '🟡' : '🟢';
    console.log(
      `${level} Sonar LOC estimate: ${total} / ${SONAR_FREE_TIER_LOC} (free-tier ceiling, margin ${SONAR_FREE_TIER_LOC - total})`,
    );
  }
  const annotation = buildLocAnnotation(total, thresholds);
  if (annotation) console.log(annotation);

  if (summaryPath) {
    try {
      appendFileSync(summaryPath, buildLocSummaryMarkdown(total, thresholds), 'utf8');
    } catch {
      // The step summary is best-effort; the console line above already carries the result.
    }
  }
  return total;
}

if (import.meta.main) {
  runSonarLocCheck();
}
