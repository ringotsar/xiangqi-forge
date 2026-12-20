import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';

const workflow = readFileSync('.github/workflows/docs.yml', 'utf8');
const designWorkflow = readFileSync('.github/workflows/design.yml', 'utf8');

describe('publication indépendante de la documentation', () => {
  it('se lance manuellement sur main et construit avant de publier', () => {
    expect(workflow).toMatch(/workflow_dispatch:/);
    expect(
      workflow.split('\n').some((line) => /^(push|pull_request|schedule):/.test(line.trimStart())),
    ).toBe(false);
    expect(workflow).toContain("github.ref == 'refs/heads/main'");
    expect(workflow.indexOf('bun run docs:build')).toBeGreaterThan(-1);
    expect(workflow.indexOf('bun run docs:deploy')).toBeGreaterThan(
      workflow.indexOf('bun run docs:build'),
    );
    expect(workflow).toContain('cancel-in-progress: false');
    expect(workflow).toContain('name: docs');
  });
});

describe('publication indépendante de la charte graphique', () => {
  it('se lance manuellement sur main et prépare design-dist avant de publier', () => {
    expect(designWorkflow).toMatch(/workflow_dispatch:/);
    expect(
      designWorkflow
        .split('\n')
        .some((line) => /^(push|pull_request|schedule):/.test(line.trimStart())),
    ).toBe(false);
    expect(designWorkflow).toContain("github.ref == 'refs/heads/main'");
    expect(designWorkflow.indexOf('bun run docs:design')).toBeGreaterThan(-1);
    expect(designWorkflow.indexOf('bun run docs:design-deploy')).toBeGreaterThan(
      designWorkflow.indexOf('bun run docs:design'),
    );
    expect(designWorkflow).toContain('cancel-in-progress: false');
    expect(designWorkflow).toContain('name: design');
  });
});
