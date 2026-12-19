import { describe, expect, it } from 'bun:test';
import config from '../../wrangler.json';
import designConfig from '../../wrangler.design.json';

const targets = [
  ['xiangqi-forge', config, ['xiangqiforge.com', 'www.xiangqiforge.com']],
  ['xiangqi-forge-alpha', config.env.alpha, ['alpha.xiangqiforge.com']],
  ['xiangqi-forge-beta', config.env.beta, ['beta.xiangqiforge.com']],
] as const;

describe('Cloudflare deployment configuration', () => {
  it.each(targets)('uses only custom domains for %s', (name, target, domains) => {
    expect(target.name).toBe(name);
    expect(target.workers_dev).toBe(false);
    expect(target.preview_urls).toBe(false);
    expect(target.routes).toEqual(domains.map((pattern) => ({ pattern, custom_domain: true })));
  });

  it('serves the static SPA build', () => {
    expect(config.assets).toEqual({
      directory: './dist',
      not_found_handling: 'single-page-application',
    });
  });

  it('configures a dedicated Worker for design.xiangqiforge.com', () => {
    expect(designConfig.name).toBe('xiangqi-forge-design');
    expect(designConfig.workers_dev).toBe(false);
    expect(designConfig.preview_urls).toBe(false);
    expect(designConfig.routes).toEqual([
      { pattern: 'design.xiangqiforge.com', custom_domain: true },
    ]);
    expect(designConfig.assets).toEqual({ directory: './design-dist' });
  });
});
