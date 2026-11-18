/**
 * Minimal cross-platform WHATWG globals available in modern browsers,
 * Node.js 22+, Web Workers, and React Native (Hermes).
 *
 * @remarks
 * Included only by `packages/core/tsconfig.json` (never shipped or merged with
 * `lib.dom.d.ts`) so that standalone core type-checking rejects DOM-only,
 * Web-Worker-only, and Node-only globals at compile time.
 *
 * @packageDocumentation
 */

interface URLSearchParams {
  get(name: string): string | null;
  set(name: string, value: string): void;
  has(name: string): boolean;
  toString(): string;
}

declare const URLSearchParams: {
  new (init?: string | Record<string, string> | [string, string][]): URLSearchParams;
};

interface URL {
  protocol: string;
  hostname: string;
  port: string;
  pathname: string;
  search: string;
  hash: string;
  username: string;
  password: string;
  readonly origin: string;
  readonly href: string;
  readonly searchParams: URLSearchParams;
  toString(): string;
}

declare const URL: {
  new (url: string, base?: string | URL): URL;
};

interface AbortSignal {
  readonly aborted: boolean;
}

interface AbortController {
  readonly signal: AbortSignal;
  abort(reason?: unknown): void;
}

declare const AbortController: {
  new (): AbortController;
};

interface PortableRequestInit {
  method?: string | undefined;
  headers?: Record<string, string> | undefined;
  body?: string | undefined;
  signal?: AbortSignal | undefined;
}

interface PortableResponse {
  readonly ok: boolean;
  readonly status: number;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

declare function fetch(input: string | URL, init?: PortableRequestInit): Promise<PortableResponse>;

interface PortableConsole {
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

declare const console: PortableConsole;
