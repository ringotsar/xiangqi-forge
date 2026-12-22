import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';

const docsWorkflow = readFileSync('.github/workflows/docs.yml', 'utf8');
const promoteWorkflow = readFileSync('.github/workflows/promote.yml', 'utf8');

describe('publication indépendante de la documentation', () => {
  it('se lance manuellement sur main et construit avant de publier', () => {
    expect(docsWorkflow).toMatch(/workflow_dispatch:/);
    expect(
      docsWorkflow
        .split('\n')
        .some((line) => /^(push|pull_request|schedule):/.test(line.trimStart())),
    ).toBe(false);
    expect(docsWorkflow).toContain("github.ref == 'refs/heads/main'");
    expect(docsWorkflow.indexOf('bun run docs:build')).toBeGreaterThan(-1);
    expect(docsWorkflow.indexOf('bun run docs:deploy')).toBeGreaterThan(
      docsWorkflow.indexOf('bun run docs:build'),
    );
    expect(docsWorkflow).toContain('cancel-in-progress: false');
    expect(docsWorkflow).toContain('name: docs');
  });
});

describe('promotion unifiée de la charte graphique dans promote.yml', () => {
  it('retire l’ancien workflow design.yml et expose la cible design dans promote.yml', () => {
    expect(existsSync('.github/workflows/design.yml')).toBe(false);
    expect(promoteWorkflow).toContain('- beta');
    expect(promoteWorkflow).toContain('- production');
    expect(promoteWorkflow).toContain('- design');
    expect(promoteWorkflow).toContain('deployments: read');
  });

  it('sérialise et vérifie le déploiement design sans exposer le jeton Cloudflare au job de vérification', () => {
    const resolveStart = promoteWorkflow.indexOf('  resolve-design:\n');
    const promoteStart = promoteWorkflow.indexOf('\n  promote-design:\n', resolveStart + 1);
    const verifyStart = promoteWorkflow.indexOf(
      '\n  verify-design-production:\n',
      promoteStart + 1,
    );
    const resolveJob = promoteWorkflow.slice(resolveStart, promoteStart);
    const promoteJob = promoteWorkflow.slice(promoteStart, verifyStart);
    const verifyJob = promoteWorkflow.slice(verifyStart);

    expect(resolveStart).toBeGreaterThan(-1);
    expect(promoteStart).toBeGreaterThan(-1);
    expect(promoteWorkflow).toContain(
      "group: ${{ inputs.target == 'beta' && 'promote-beta' || 'promote-production-design' }}",
    );
    expect(promoteWorkflow).toContain('cancel-in-progress: false');
    expect(promoteWorkflow).not.toContain('group: deploy-design-production');
    // Keeping `environment: design` off `resolve-design` avoids creating a no-op GitHub
    // Deployment (or requesting approval) when production has no charter changes.
    expect(resolveJob).toContain('needs: [promote, verify-production]');
    expect(resolveJob).toContain('!cancelled()');
    expect(resolveJob).toContain("needs.verify-production.result == 'success'");
    expect(resolveJob).toContain('bash .github/ci/resolve-design-release.sh');
    expect(resolveJob).not.toMatch(/^\s+environment:/m);
    expect(resolveJob).not.toContain('CLOUDFLARE_API_TOKEN');

    expect(promoteJob).toContain('needs: [resolve-design]');
    expect(promoteJob).toContain("needs.resolve-design.outputs.should_deploy == 'true'");
    expect(promoteJob).toContain('restored_digest');
    expect(promoteJob).toContain('EXPECTED_DIGEST');
    expect(promoteJob).toContain('name: design');
    expect(promoteJob).toContain('url: https://design.xiangqiforge.com');
    expect(promoteJob).toContain(
      'bun run wrangler deploy --config wrangler.design.json --env="" --message "$RELEASE_SHA"',
    );

    expect(verifyStart).toBeGreaterThan(-1);
    expect(verifyJob).not.toContain('environment:');
    expect(verifyJob).not.toContain('CLOUDFLARE_API_TOKEN');
    expect(verifyJob).toContain('contents: write');
    // The verified-promotion receipt (and its non-expiring annotated tag) are the only
    // source of truth for "which charter is live in production"; both are recorded only
    // after the live verification above.
    expect(verifyJob.indexOf('bash .github/ci/verify-release.sh')).toBeGreaterThan(-1);
    expect(verifyJob.indexOf('xiangqi-forge-design-release')).toBeGreaterThan(
      verifyJob.indexOf('bash .github/ci/verify-release.sh'),
    );
    expect(verifyJob.indexOf('design-production-verified')).toBeGreaterThan(
      verifyJob.indexOf('bash .github/ci/verify-release.sh'),
    );
    expect(verifyJob).toContain('Record verified Design production provenance');
    expect(verifyJob).toContain('Record non-expiring Design production tag');
    const tagStepStart = verifyJob.indexOf('Record non-expiring Design production tag');
    expect(tagStepStart).toBeGreaterThan(
      verifyJob.indexOf('Upload verified Design production provenance'),
    );
    const tagStep = verifyJob.slice(tagStepStart);
    expect(tagStep).toContain('continue-on-error: true');
    expect(tagStep).toContain('::warning::');
    expect(tagStep).toContain('tagger[name]=github-actions[bot]');
    expect(tagStep).toContain(
      'type == "object" and .ref == "refs/tags/design-production-verified"',
    );
    expect(tagStep).toContain(
      'type == "object" and .ref == "refs/tags/design-production-verified"',
    );
    expect(verifyJob).toContain('VERIFY_PROFILE: design');
    expect(verifyJob).toContain('ARTIFACT_NAME: xiangqi-forge-design-dist');
    expect(verifyJob).toContain('DESIGN_CF_ACCESS_CLIENT_ID');
  });
});
