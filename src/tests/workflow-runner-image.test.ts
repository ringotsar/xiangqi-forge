/**
 * Guards the runner image shared by every workflow.
 *
 * The image (`ubuntu-24.04`) is deliberately written in plain text in each workflow rather than
 * read from a repository variable: a variable would move a build input out of the repository,
 * where no diff, review or clone can see it. The price of that choice is 16 occurrences
 * (12 `runs-on:` and 4 Playwright cache keys), and the risk is forgetting one when the image
 * changes — a half-updated pipeline restores a browser built for another Ubuntu and fails with
 * `libicudata.so.78: cannot open shared object file`, as observed on PR #86.
 *
 * This test is the answer to that risk: the literals may be many, but they can no longer
 * disagree. Change the image by editing all of them; this file tells you if you missed one.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const WORKFLOWS_DIR = resolve(process.cwd(), '.github/workflows');

/** An image name GitHub accepts for a hosted Ubuntu runner, e.g. `ubuntu-24.04`. */
const RUNNER_IMAGE = /^ubuntu-\d{2}\.\d{2}$/;

interface WorkflowSource {
  name: string;
  content: string;
}

function readWorkflows(): WorkflowSource[] {
  return readdirSync(WORKFLOWS_DIR)
    .filter((file) => file.endsWith('.yml') || file.endsWith('.yaml'))
    .sort()
    .map((file) => ({ name: file, content: readFileSync(join(WORKFLOWS_DIR, file), 'utf-8') }));
}

/** Values declared by `runs-on:` lines; an empty string marks the list form. */
function declaredImages(content: string): string[] {
  const images: string[] = [];
  for (const line of content.split('\n')) {
    const match = /^\s*runs-on:\s*(.*)$/.exec(line);
    if (!match) continue;
    const value = (match[1] ?? '')
      .replace(/\s+#.*$/, '')
      .trim()
      .replace(/^['"]|['"]$/g, '');
    images.push(value);
  }
  return images;
}

/** Image baked into the Playwright cache keys (`<os>-<image>-playwright-…`). */
function cacheKeyImages(content: string): string[] {
  const images: string[] = [];
  for (const line of content.split('\n')) {
    const match = /^\s*key:\s*\$\{\{\s*runner\.os\s*\}\}-(ubuntu-\d{2}\.\d{2})-playwright-/.exec(
      line,
    );
    if (match?.[1]) images.push(match[1]);
  }
  return images;
}

describe('Workflow runner image', () => {
  const workflows = readWorkflows();
  const runsOn = workflows.flatMap((workflow) =>
    declaredImages(workflow.content).map((image) => ({ file: workflow.name, image })),
  );
  const keys = workflows.flatMap((workflow) =>
    cacheKeyImages(workflow.content).map((image) => ({ file: workflow.name, image })),
  );

  it('finds the workflows it is supposed to guard', () => {
    expect(workflows.map((workflow) => workflow.name)).toEqual(
      expect.arrayContaining([
        'ci.yml',
        'promote.yml',
        'security-audit.yml',
        'visual-validation.yml',
      ]),
    );
    expect(runsOn.length).toBeGreaterThan(0);
  });

  it('declares one single runner image across every workflow', () => {
    const values = [...new Set(runsOn.map((entry) => entry.image))];
    const detail = runsOn.map((entry) => `${entry.file}: ${entry.image || '<liste>'}`).join(', ');
    expect(new Set(values).size, `images trouvées — ${detail}`).toBe(1);
  });

  it('uses a literal Ubuntu image, not an empty or computed value', () => {
    for (const entry of runsOn) {
      expect(entry.image, `${entry.file} : runs-on vide ou en liste`).toMatch(RUNNER_IMAGE);
    }
  });

  it('bakes the same image into every Playwright cache key', () => {
    const image = [...new Set(runsOn.map((entry) => entry.image))][0];
    expect(keys.length, 'aucune clé de cache Playwright trouvée').toBeGreaterThan(0);
    for (const entry of keys) {
      expect(entry.image, `${entry.file} : clé de cache sur une autre image`).toBe(image);
    }
  });

  it('does not read the image from a repository variable', () => {
    // Decision of 21 November 2026: the image stays in the repository. A `vars.CI_RUNNER_IMAGE`
    // would move it into the GitHub settings, invisible to review — rejected for that reason.
    for (const workflow of workflows) {
      expect(workflow.content, workflow.name).not.toContain('CI_RUNNER_IMAGE');
    }
  });
});
