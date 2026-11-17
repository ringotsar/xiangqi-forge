/**
 * Tests for the Cloudflare production deploy script (scripts/deploy-prod.mjs).
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'vitest';
import {
  maskDeployHookUrl,
  validateDeployHookUrl,
  triggerCloudflareDeploy,
} from '../../scripts/deploy-prod.mjs';

describe('Cloudflare Production Deploy Script (scripts/deploy-prod.mjs)', () => {
  const VALID_HOOK =
    'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/abcdef12-3456-7890-abcd-ef1234567890';

  describe('maskDeployHookUrl', () => {
    it('masks the secret hook identifier at the end of the pathname', () => {
      const parsed = new URL(VALID_HOOK);
      const masked = maskDeployHookUrl(parsed);
      expect(masked).toContain(
        'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/abcd***',
      );
      expect(masked).not.toContain('ef1234567890');
    });

    it('handles short pathnames safely', () => {
      const parsed = new URL('https://api.cloudflare.com/');
      expect(maskDeployHookUrl(parsed)).toBe('https://api.cloudflare.com/...');
    });
  });

  describe('validateDeployHookUrl', () => {
    it('rejects undefined or empty strings', () => {
      expect(validateDeployHookUrl(undefined).error).toContain('is not set or empty');
      expect(validateDeployHookUrl('').error).toContain('is not set or empty');
      expect(validateDeployHookUrl('   ').error).toContain('is not set or empty');
    });

    it('rejects malformed URLs', () => {
      expect(validateDeployHookUrl('not-a-url').error).toContain('not a valid URL');
    });

    it('rejects non-HTTPS protocols', () => {
      expect(validateDeployHookUrl('http://api.cloudflare.com/client/v4/deploy').error).toContain(
        'must use HTTPS',
      );
    });

    it('rejects foreign hostnames', () => {
      expect(validateDeployHookUrl('https://evil.com/client/v4/deploy').error).toContain(
        'must target "api.cloudflare.com"',
      );
    });

    it('rejects paths that do not start with /client/v4/', () => {
      expect(validateDeployHookUrl('https://api.cloudflare.com/other/path').error).toContain(
        'must start with "/client/v4/"',
      );
    });

    it('accepts valid Cloudflare deploy hook URLs', () => {
      const result = validateDeployHookUrl(VALID_HOOK);
      expect(result.error).toBeUndefined();
      expect(result.url).toBeInstanceOf(URL);
      expect(result.url?.hostname).toBe('api.cloudflare.com');
    });
  });

  describe('triggerCloudflareDeploy', () => {
    it('fails when URL validation fails', async () => {
      const errorLog: string[] = [];
      const result = await triggerCloudflareDeploy({
        hookUrl: '',
        error: (msg: string) => errorLog.push(msg),
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeDefined();
      expect(errorLog.length).toBeGreaterThan(0);
      expect(errorLog[0]).toContain('CLOUDFLARE_DEPLOY_HOOK_URL is not set or empty');
    });

    it('successfully triggers deploy when Cloudflare returns HTTP 200', async () => {
      const logs: string[] = [];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
      } as Response);

      const result = await triggerCloudflareDeploy({
        hookUrl: VALID_HOOK,
        fetchImpl: mockFetch,
        log: (msg: string) => logs.push(msg),
      });

      expect(result.success).toBe(true);
      expect(result.statusCode).toBe(200);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledWith(
        VALID_HOOK,
        expect.objectContaining({
          method: 'POST',
        }),
      );

      // Invariant: logs must never print the unmasked secret token
      const fullLog = logs.join('\n');
      expect(fullLog).toContain('Deployment successfully triggered (HTTP 200).');
      expect(fullLog).not.toContain('ef1234567890');
    });

    it('handles HTTP error status codes from Cloudflare', async () => {
      const errors: string[] = [];
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      } as Response);

      const result = await triggerCloudflareDeploy({
        hookUrl: VALID_HOOK,
        fetchImpl: mockFetch,
        error: (msg: string) => errors.push(msg),
      });

      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(404);
      expect(errors[0]).toContain('Cloudflare hook returned HTTP 404 Not Found.');
      expect(errors.join('\n')).not.toContain('ef1234567890');
    });

    it('handles network / fetch exceptions safely without leaking the URL', async () => {
      const errors: string[] = [];
      const mockFetch = vi.fn().mockRejectedValue(new Error(`Fetch failed to ${VALID_HOOK}`));

      const result = await triggerCloudflareDeploy({
        hookUrl: VALID_HOOK,
        fetchImpl: mockFetch,
        error: (msg: string) => errors.push(msg),
      });

      expect(result.success).toBe(false);
      expect(result.errorMessage).toBeDefined();
      expect(errors[0]).toContain('Network or fetch error');
      // Verifies sanitization of the error message: the secret token is not displayed
      expect(errors.join('\n')).not.toContain('ef1234567890');
    });
  });
});
