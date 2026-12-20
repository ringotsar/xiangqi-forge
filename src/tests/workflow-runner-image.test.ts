/**
 * Guards the runner image shared by every workflow and every composite action.
 *
 * The image (`ubuntu-26.04`) is deliberately written in plain text in each workflow rather than
 * read from a repository variable: a variable would move a build input out of the repository,
 * where no diff, review or clone can see it.
 *
 * The price of that choice is 21 `runs-on:` entries (20 Ubuntu and 1 pinned macOS runner for
 * `e2e-mobile-safari`), 5 Linux Playwright/apt cache keys and 1 macOS Playwright cache key. The
 * risk is forgetting one when an image changes — a half-updated pipeline restores a browser built
 * for another OS release and fails with `libicudata.so.78: cannot open shared object file`, as
 * observed on PR #86.
 *
 * This test is the answer to that risk: the literals may be many, but they can no longer
 * disagree. Change the image by editing all of them; this file tells you if you missed one.
 */
import { describe, expect, it } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix, resolve, sep } from 'node:path';

const WORKFLOWS_DIR = resolve(process.cwd(), '.github/workflows');
const ACTIONS_DIR = resolve(process.cwd(), '.github/actions');

/** An image name GitHub accepts for a hosted Ubuntu runner, e.g. `ubuntu-26.04`. */
const RUNNER_IMAGE = /^ubuntu-\d{2}\.\d{2}$/;

interface WorkflowSource {
  name: string;
  content: string;
}

function readYamlFiles(dir: string): WorkflowSource[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return readYamlFiles(path);
      if (!entry.name.endsWith('.yml') && !entry.name.endsWith('.yaml')) return [];
      const name = path
        .slice(resolve(process.cwd()).length + 1)
        .split(sep)
        .join(posix.sep);
      return [{ name, content: readFileSync(path, 'utf-8') }];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every file that can pin a runner image: workflows and the composite actions they call. */
function readWorkflows(): WorkflowSource[] {
  return [...readYamlFiles(WORKFLOWS_DIR), ...readYamlFiles(ACTIONS_DIR)];
}

/** Strips an optional trailing YAML comment (preceded by whitespace) and surrounding quotes. */
function stripYamlValue(raw: string): string {
  const comment = raw.indexOf('#');
  const prevChar = comment > 0 ? raw[comment - 1] : undefined;
  const withoutComment =
    comment > 0 && prevChar !== undefined && /\s/.test(prevChar) ? raw.slice(0, comment) : raw;
  return withoutComment.trim().replace(/^['"]|['"]$/g, '');
}

/** Parses the runner image literal from a `runs-on:` line (empty string for list form). */
function parseRunsOnValue(line: string): string | null {
  const trimmed = line.trimStart();
  if (!trimmed.startsWith('runs-on:')) return null;
  return stripYamlValue(trimmed.slice('runs-on:'.length));
}

/** Values declared by `runs-on:` lines; an empty string marks the list form. */
function declaredImages(content: string): string[] {
  const images: string[] = [];
  for (const line of content.split('\n')) {
    const value = parseRunsOnValue(line);
    if (value !== null) images.push(value);
  }
  return images;
}

/** Image baked into the Playwright cache keys (`<os>-<image>-playwright-…`). */
function cacheKeyImages(content: string): string[] {
  const images: string[] = [];
  for (const line of content.split('\n')) {
    // Both key families in use: `<os>-<image>-playwright-…` for the browser caches and
    // `<os>-<image>-apt-…` for the apt archives.
    const match =
      /^\s*key:\s*\$\{\{\s*runner\.os\s*\}\}-(ubuntu-\d{2}\.\d{2})-(?:playwright|apt)-/.exec(line);
    if (match?.[1]) images.push(match[1]);
  }
  return images;
}

/** Image name pinned for the single macOS runner (`e2e-mobile-safari`). */
const MACOS_RUNNER_IMAGE = 'macos-26';

/** Extracts the lines belonging to a named job block inside a workflow file. */
function jobBlockLines(content: string, jobId: string): string[] | null {
  const lines = content.split('\n');
  const start = lines.findIndex((line) => line === `  ${jobId}:`);
  if (start === -1) return null;
  const block: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^ {2}[a-zA-Z0-9_-]+:$/.test(line)) break;
    block.push(line);
  }
  return block;
}

/** Extracts the `runs-on:` value declared inside a named job block in a workflow. */
function jobRunnerImage(content: string, jobId: string): string | null {
  const block = jobBlockLines(content, jobId);
  if (block === null) return null;
  for (const line of block) {
    const value = parseRunsOnValue(line);
    if (value !== null) return value;
  }
  return null;
}

/** Raw macOS Playwright cache keys (any key containing `macos-` and `playwright-`). */
function macosCacheKeyLines(content: string): string[] {
  const found: string[] = [];
  for (const line of content.split('\n')) {
    if (/^\s*key:.*macos-.*playwright-/.test(line)) {
      found.push(line.trim());
    }
  }
  return found;
}

/** Extracts the `path:` value declared inside a named step block of a specific job. */
function jobStepCachePath(content: string, jobId: string, stepName: string): string | null {
  const block = jobBlockLines(content, jobId);
  if (block === null) return null;
  const start = block.findIndex((line) => line.trim() === `- name: ${stepName}`);
  if (start === -1) return null;
  for (const line of block.slice(start + 1)) {
    if (line.trimStart().startsWith('- name:')) break;
    const match = /^\s*path:\s*(.+)$/.exec(line);
    if (match?.[1]) return stripYamlValue(match[1]);
  }
  return null;
}

describe('Workflow runner image', () => {
  const workflows = readWorkflows();
  const runsOn = workflows.flatMap((workflow) =>
    declaredImages(workflow.content).map((image) => ({ file: workflow.name, image })),
  );
  const keys = workflows.flatMap((workflow) =>
    cacheKeyImages(workflow.content).map((image) => ({ file: workflow.name, image })),
  );
  const macKeyLines = workflows.flatMap((workflow) =>
    macosCacheKeyLines(workflow.content).map((line) => ({ file: workflow.name, line })),
  );

  it('finds the workflows it is supposed to guard', () => {
    expect(workflows.map((workflow) => workflow.name)).toEqual(
      expect.arrayContaining([
        '.github/workflows/ci.yml',
        '.github/workflows/design.yml',
        '.github/workflows/docs.yml',
        '.github/workflows/gemini-manual-pr-review.yml',
        '.github/workflows/promote.yml',
        '.github/workflows/security-audit.yml',
        '.github/workflows/visual-validation.yml',
        '.github/actions/apt-archive-cache/action.yml',
      ]),
    );
    expect(runsOn).toHaveLength(21);
  });

  it('declares one single Ubuntu runner image across non-macOS workflows', () => {
    const macosEntries = runsOn.filter((entry) => entry.image === MACOS_RUNNER_IMAGE);
    expect(macosEntries).toEqual([{ file: '.github/workflows/ci.yml', image: MACOS_RUNNER_IMAGE }]);
    const ciWorkflow = workflows.find((workflow) => workflow.name === '.github/workflows/ci.yml');
    expect(ciWorkflow ? jobRunnerImage(ciWorkflow.content, 'e2e-mobile-safari') : null).toBe(
      MACOS_RUNNER_IMAGE,
    );
    const ubuntuEntries = runsOn.filter((entry) => entry.image !== MACOS_RUNNER_IMAGE);
    const values = [...new Set(ubuntuEntries.map((entry) => entry.image))];
    const detail = ubuntuEntries
      .map((entry) => `${entry.file}: ${entry.image || '<liste>'}`)
      .join(', ');
    expect(new Set(values).size, `images trouvées — ${detail}`).toBe(1);
  });

  it('uses a literal Ubuntu image on every non-macOS runner, not an empty or computed value', () => {
    const ubuntuEntries = runsOn.filter((entry) => entry.image !== MACOS_RUNNER_IMAGE);
    for (const entry of ubuntuEntries) {
      expect(entry.image, `${entry.file} : runs-on vide ou en liste`).toMatch(RUNNER_IMAGE);
    }
  });

  it('bakes the same Ubuntu image into every Linux Playwright and apt cache key', () => {
    const ubuntuImages = [
      ...new Set(runsOn.filter((entry) => entry.image !== MACOS_RUNNER_IMAGE).map((e) => e.image)),
    ];
    const image = ubuntuImages[0];
    // `e2e-mobile-safari` runs on `macos-26` and uses its own OS+arch Playwright cache key.
    expect(keys, 'clés de cache Playwright et apt attendues').toHaveLength(5);
    for (const entry of keys) {
      expect(entry.image, `${entry.file} : clé de cache sur une autre image`).toBe(image);
    }
    expect(macKeyLines, 'clé de cache Playwright macOS attendue').toEqual([
      {
        file: '.github/workflows/ci.yml',
        line: `key: \${{ runner.os }}-${MACOS_RUNNER_IMAGE}-\${{ runner.arch }}-playwright-webkit-\${{ steps.playwright-version.outputs.version }}`,
      },
    ]);
    const ciWorkflow = workflows.find((workflow) => workflow.name === '.github/workflows/ci.yml');
    expect(
      ciWorkflow
        ? jobStepCachePath(
            ciWorkflow.content,
            'e2e-mobile-safari',
            'Restore Playwright webkit from cache',
          )
        : null,
    ).toBe('~/Library/Caches/ms-playwright');
  });

  it('caches and reports only top-level .deb files, not APT’s private partial directory', () => {
    const action = workflows.find(
      (workflow) => workflow.name === '.github/actions/apt-archive-cache/action.yml',
    );
    const reportStep = action?.content.split('    - name: Report the restored archives\n')[1] ?? '';

    expect(action?.content).toContain('path: /var/cache/apt/archives/*.deb');
    expect(reportStep).toMatch(/find "\$archive_dir" -maxdepth 1 -type f -name '\*\.deb'/);
    expect(reportStep).not.toContain('du -sk');
  });

  it('transfers the ownership of the apt archives instead of deleting them', () => {
    // `ci.yml` runs `playwright install --with-deps` *before* this action on the browser-cache-miss
    // branch: those `.deb` files are the only ones such a run will ever hold. Deleting them leaves
    // the entry saved at the end of the job empty — a cache that hits and restores nothing.
    const action = workflows.find(
      (workflow) => workflow.name === '.github/actions/apt-archive-cache/action.yml',
    );
    const ownershipStep =
      action?.content
        .split("    - name: Hand apt's archives to the runner\n")[1]
        ?.split('\n    - name: ')[0] ?? '';

    expect(ownershipStep).toContain('install -d -o "$(id -u)"');
    expect(ownershipStep).toContain('-exec chown "$(id -u):$(id -g)" {} +');
    expect(ownershipStep).not.toContain('-delete');
    expect(ownershipStep).not.toContain('rm ');
  });

  it('does not read the image from a repository variable', () => {
    // Decision of 21 November 2026: the image stays in the repository. A `vars.CI_RUNNER_IMAGE`
    // would move it into the GitHub settings, invisible to review — rejected for that reason.
    for (const workflow of workflows) {
      expect(workflow.content, workflow.name).not.toContain('CI_RUNNER_IMAGE');
    }
  });
});
