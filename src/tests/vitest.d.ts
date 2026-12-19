/// <reference types="bun" />
declare module 'vitest' {
  import type * as BunTest from 'bun:test';

  export * from 'bun:test';

  export const vi: Omit<typeof BunTest.vi, 'stubGlobal'> & {
    stubGlobal(name: string, value: unknown): typeof vi;
  };
}
