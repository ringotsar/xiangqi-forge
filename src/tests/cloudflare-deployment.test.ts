import { describe, expect, it } from 'vitest';
import config from '../../wrangler.json';

const targets = [
  ['xiangqi-forge', config, ['xiangqiforge.com', 'www.xiangqiforge.com']],
  ['xiangqi-forge-alpha', config.env.alpha, ['alpha.xiangqi-forge.com']],
  ['xiangqi-forge-beta', config.env.beta, ['beta.xiangqi-forge.com']],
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
});
