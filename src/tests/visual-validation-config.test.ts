/**
 * Keeps visual comparisons strict while leaving baseline replacement an explicit action.
 *
 * @packageDocumentation
 */
import { describe, expect, it, vi } from 'bun:test';
import config from '../../playwright.config';
import packageJson from '../../package.json';

describe('visual validation configuration', () => {
  it('fails on missing baselines instead of creating them during a comparison', () => {
    expect(config.updateSnapshots).toBe('none');
  });

  it('records Playwright video only on first retry in CI while retaining failures locally', async () => {
    try {
      vi.resetModules();
      vi.stubEnv('CI', '');
      const localConfig = (await import('../../playwright.config')).default;
      expect(localConfig.retries).toBe(0);
      expect(localConfig.use?.video).toBe('retain-on-failure');

      vi.resetModules();
      vi.stubEnv('CI', 'true');
      const ciConfig = (await import('../../playwright.config')).default;
      expect(ciConfig.retries).toBe(1);
      expect(ciConfig.use?.video).toBe('on-first-retry');
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it('keeps ordinary visual runs separate from intentional baseline replacement', () => {
    expect(packageJson.scripts['test:e2e:visual']).not.toContain('--update-snapshots');
    expect(packageJson.scripts['test:e2e:visual:update']).toContain('--update-snapshots=all');
  });

  it.each([
    ['mobile-chrome-visual', 'chromium'],
    ['mobile-safari-visual', 'webkit'],
  ] as const)('keeps %s on its own browser and the visual spec only', (projectName, browser) => {
    const project = config.projects?.find(({ name }) => name === projectName);
    expect(project).toBeDefined();
    expect(project?.use?.defaultBrowserType).toBe(browser);
    expect(project?.testMatch).toBeInstanceOf(RegExp);
    const matcher = project?.testMatch as RegExp;
    expect(matcher.test('mobile-visual.spec.ts')).toBe(true);
    expect(matcher.test('mobile-layout.spec.ts')).toBe(false);
    expect(matcher.test('engine-analysis.spec.ts')).toBe(false);
  });
});
