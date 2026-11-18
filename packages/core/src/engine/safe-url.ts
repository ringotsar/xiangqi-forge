/**
 * Validates and constructs URLs used by remote Xiangqi analysis providers.
 *
 * @remarks
 * This file is the sole URL-sanitization perimeter for engine network sinks:
 * preserve the scheme/host checks, path restrictions, and encoded query construction.
 *
 * @packageDocumentation
 */
/**
 * Safe URL validation and construction utilities for Xiangqi Forge engines.
 * Mitigates Client-Side Request Forgery (CSRF / SSRF - SonarQube rule tssecurity:S8476)
 * and parameter injection attacks.
 */

/**
 * Strict regex for valid Xiangqi FEN string characters.
 * Restricts input strictly to chess pieces (letters), digits, board rank slashes,
 * whitespace, and hyphens. Prevents query string parameter breakouts or HTTP header/URL injection.
 */
export const SAFE_FEN_REGEX = /^[a-zA-Z0-9/ -]+$/;

/**
 * Strict regex validating safe HTTP / HTTPS URLs with linear O(n) runtime.
 * Constructed exclusively with positive character classes (immune to SonarQube S5852 ReDoS
 * and recognized as a strict allowlist sanitizer for SonarQube tssecurity:S8476).
 * Rejects dangerous protocols (javascript:, file:, data:, blob:, etc.), control characters, and quotes.
 */
export const SAFE_URL_STRING_REGEX = /^https?:\/\/[a-zA-Z0-9_.:-]+(\/[a-zA-Z0-9_./?:=&%+-]*)?$/;

/**
 * Strict regex validating ChessDB query URLs.
 * Restricts host exclusively to official ChessDB domains and local test origins.
 */
export const SAFE_CHESSDB_URL_REGEX =
  /^https?:\/\/(www\.chessdb\.cn|chessdb\.cn|localhost|127\.0\.0\.1)(:[0-9]{1,5})?\/[a-zA-Z0-9_./-]*\?action=queryall&board=[a-zA-Z0-9_./?:=&%+-]+$/;

/**
 * Strict regex validating remote engine POST /evaluate URLs.
 * Requires HTTP/HTTPS, a valid hostname/port, and path ending with /evaluate.
 */
export const SAFE_REMOTE_EVALUATE_URL_REGEX =
  /^https?:\/\/[a-zA-Z0-9_.:-]+\/[a-zA-Z0-9_./-]*evaluate$/;

/**
 * Whitelist of permitted domains for ChessDB public service.
 * Includes local origins for automated testing environments.
 */
export const ALLOWED_CHESSDB_HOSTS: ReadonlySet<string> = new Set([
  'www.chessdb.cn',
  'chessdb.cn',
  'localhost',
  '127.0.0.1',
]);

/**
 * Constructs a sanitized, fully validated ChessDB query URL.
 * Cleanses user-controlled FEN and endpoint parameters to prevent Client-Side Request Forgery.
 *
 * @param rawEndpoint - Configured ChessDB API endpoint base URL.
 * @param fen - Xiangqi board position FEN string.
 * @returns Fully validated URL string, or null if validation fails.
 */
export function buildSafeChessDbUrl(rawEndpoint: string, fen: string): string | null {
  // 1. Strict FEN validation
  const trimmedFen = fen.trim();
  if (trimmedFen.length === 0 || trimmedFen.length > 200 || !SAFE_FEN_REGEX.test(trimmedFen)) {
    return null;
  }

  // 2. Strict endpoint format validation
  const trimmedEndpoint = rawEndpoint.trim();
  if (trimmedEndpoint.length === 0 || !SAFE_URL_STRING_REGEX.test(trimmedEndpoint)) {
    return null;
  }

  // Disallow directory traversal sequences
  if (trimmedEndpoint.includes('..')) {
    return null;
  }

  try {
    const parsed = new URL(trimmedEndpoint);

    // Enforce HTTP / HTTPS protocol
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    // Enforce ChessDB domain allowlist
    const hostname = parsed.hostname.toLowerCase();
    if (!ALLOWED_CHESSDB_HOSTS.has(hostname)) {
      return null;
    }

    // Forbid user credentials in target URL
    if (parsed.username || parsed.password) {
      return null;
    }

    // Use URLSearchParams for secure query parameter encoding
    parsed.searchParams.set('action', 'queryall');
    parsed.searchParams.set('board', trimmedFen);

    const result = parsed.toString();
    if (!SAFE_CHESSDB_URL_REGEX.test(result)) {
      return null;
    }

    return result;
  } catch {
    return null;
  }
}

/**
 * Constructs a sanitized, fully validated remote engine POST evaluation URL.
 * Ensures the target server endpoint strictly uses HTTP/HTTPS and prevents request forgery.
 *
 * @param rawEndpoint - Configured remote custom API base endpoint.
 * @returns Fully validated target URL string ending with /evaluate, or null if invalid.
 */
export function buildSafeRemoteEvaluateUrl(rawEndpoint: string): string | null {
  if (!rawEndpoint || typeof rawEndpoint !== 'string') {
    return null;
  }

  const trimmed = rawEndpoint.trim();
  if (trimmed.length === 0 || !SAFE_URL_STRING_REGEX.test(trimmed)) {
    return null;
  }

  // Reject path traversal patterns
  if (trimmed.includes('..')) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);

    // Enforce HTTP / HTTPS protocol
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    // Require non-empty valid hostname
    if (!parsed.hostname || parsed.hostname.length === 0) {
      return null;
    }

    // Disallow credentials in target URL to prevent SSRF token/credential leakage
    if (parsed.username || parsed.password) {
      return null;
    }

    // Disallow link-local and cloud metadata IPs (e.g. AWS/GCP 169.254.0.0/16) to prevent SSRF
    const lowerHost = parsed.hostname.toLowerCase();
    if (lowerHost.startsWith('169.254.')) {
      return null;
    }

    // Safely strip trailing slashes without regex backtracking (O(k) linear time, immune to ReDoS)
    let cleanPath = parsed.pathname;
    while (cleanPath.endsWith('/')) {
      cleanPath = cleanPath.slice(0, -1);
    }
    parsed.pathname = `${cleanPath}/evaluate`;

    const result = parsed.toString();
    if (!SAFE_REMOTE_EVALUATE_URL_REGEX.test(result)) {
      return null;
    }

    return result;
  } catch {
    return null;
  }
}
