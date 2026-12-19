import { describe, expect, it, vi } from 'bun:test';
import { captureIndex } from '../../.github/ci/capture-index';
import { sha256Hex } from '../../scripts/ci/verify-deployment';

const html = '<html><div id="root"></div></html>';

function fakeResponse(status: number, url: string, body: string): Response {
  return { status, url, text: async () => body } as Response;
}

describe('rollback: capture previous index', () => {
  it('records the exact index and sends a configured Access token', async () => {
    const get = Object.assign(
      vi.fn<typeof fetch>().mockResolvedValue(fakeResponse(200, 'https://example.test/', html)),
      { preconnect: () => {} },
    );
    const digest = await captureIndex('https://example.test/', get, {
      CF_ACCESS_CLIENT_ID: 'id',
      CF_ACCESS_CLIENT_SECRET: 'secret',
    });
    expect(digest).toBe(sha256Hex(html));
    expect(get.mock.calls[0]?.[1]?.headers).toEqual({
      'CF-Access-Client-Id': 'id',
      'CF-Access-Client-Secret': 'secret',
    });
  });

  it('refuses an error, another host, an Access page, non-app HTML or plain HTTP', async () => {
    const responses = [
      fakeResponse(503, 'https://example.test/', html),
      fakeResponse(200, 'https://elsewhere.test/', html),
      fakeResponse(200, 'http://example.test/', html),
      fakeResponse(200, 'https://example.test/', '<title>Cloudflare Access</title>'),
      fakeResponse(200, 'https://example.test/', '<html>not the app</html>'),
    ];
    for (const response of responses) {
      const get = Object.assign(vi.fn<typeof fetch>().mockResolvedValue(response), {
        preconnect: () => {},
      });
      await expect(captureIndex('https://example.test/', get, {})).rejects.toThrow();
    }
    await expect(
      captureIndex(
        'http://example.test/',
        Object.assign(vi.fn<typeof fetch>(), { preconnect: () => {} }),
        {},
      ),
    ).rejects.toThrow();
  });
});
