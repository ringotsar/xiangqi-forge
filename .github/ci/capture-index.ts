/** Capture the live index without ever printing its contents or Access credentials. */
import { pathToFileURL } from 'node:url';
import {
  isAccessLoginPage,
  readAccessHeaders,
  sha256Hex,
} from '../../scripts/ci/verify-deployment';

export async function captureIndex(
  url: string,
  fetchImpl: typeof fetch = fetch,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<string> {
  const expected = new URL(url);
  if (expected.protocol !== 'https:') throw new Error('Expected HTTPS');
  const accessHeaders = readAccessHeaders(env);
  const response = await fetchImpl(expected, {
    redirect: 'follow',
    signal: AbortSignal.timeout(15_000),
    ...(accessHeaders ? { headers: accessHeaders } : {}),
  });
  const body = await response.text();
  if (
    response.status !== 200 ||
    new URL(response.url).origin !== expected.origin ||
    isAccessLoginPage(response, body) ||
    !body.includes('id="root"')
  ) {
    throw new Error('Cannot capture a trustworthy previous index');
  }
  return sha256Hex(body);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DEPLOYMENT_URL;
  if (!url) throw new Error('DEPLOYMENT_URL is required');
  captureIndex(url).then(
    (digest) => console.log(digest),
    () => {
      console.error('Previous page could not be recorded.');
      process.exitCode = 1;
    },
  );
}
