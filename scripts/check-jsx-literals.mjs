#!/usr/bin/env node
/**
 * Informative scan: list JSX text nodes that may be French (or other human)
 * copy written straight into the markup instead of going through `t()`.
 *
 * @remarks
 * **Never fails the build** (always exits 0): findings require human review —
 * many are false positives (symbols, numbers, proper nouns, placeholders).
 * Run with `npm run check:jsx-literals`. Part of vague D of Point 4
 * (docs/architecture-improvement-plans.md); not wired into any CI job.
 *
 * @packageDocumentation
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SCAN_DIR = join(ROOT, 'src', 'modules');

/** Directories whose .tsx files are scanned. */
const isScannable = (file) =>
  file.endsWith('.tsx') && !file.includes('__tests__') && !file.includes('.test.');

const collect = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collect(full, out);
    else if (isScannable(full)) out.push(full);
  }
  return out;
};

// JSX text: letters and punctuation sitting between '>' and '<', possibly spanning lines.
const JSX_TEXT = />([^<>{}][^<>{}]*[A-Za-zÀ-ÿ][^<>{}]*)</g;
// A "suspicious" string: contains a space between two letters (i.e. real words).
const LOOKS_LIKE_COPY = /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}\s+[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/;

const findings = [];
for (const file of collect(SCAN_DIR)) {
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  for (let n = 0; n < lines.length; n += 1) {
    const line = lines[n];
    for (const match of line.matchAll(JSX_TEXT)) {
      const text = match[1].trim();
      if (LOOKS_LIKE_COPY.test(text)) {
        findings.push({ file: relative(ROOT, file), line: n + 1, text });
      }
    }
  }
}

if (findings.length === 0) {
  console.log('check:jsx-literals — no candidate JSX text found.');
} else {
  console.log(`check:jsx-literals — ${findings.length} candidate(s) for human review:`);
  for (const { file, line, text } of findings) {
    console.log(`  ${file}:${line}  ${text.length > 90 ? `${text.slice(0, 90)}…` : text}`);
  }
}
console.log('\nInformative only — nothing here fails the build; review each hit and localize it via t() or document it.');
