import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync('.github/workflows/docs.yml', 'utf8');

describe('publication indépendante de la documentation', () => {
  it('se lance manuellement sur main et construit avant de publier', () => {
    expect(workflow).toMatch(/workflow_dispatch:/);
    expect(workflow).not.toMatch(/^\s*(push|pull_request|schedule):/m);
    expect(workflow).toContain("github.ref == 'refs/heads/main'");
    expect(workflow.indexOf('bun run docs:build')).toBeGreaterThan(-1);
    expect(workflow.indexOf('bun run docs:deploy')).toBeGreaterThan(
      workflow.indexOf('bun run docs:build'),
    );
    expect(workflow).toContain('cancel-in-progress: false');
    expect(workflow).toContain('name: docs');
  });
});
