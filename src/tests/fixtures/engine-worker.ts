import { vi } from 'vitest';

/** Supplies a Worker-shaped fixture for engine tests that skip the UCI handshake. */
export function createReadyWorkerMock(): Worker {
  return Object.assign(new EventTarget(), {
    onmessage: null,
    onmessageerror: null,
    onerror: null,
    postMessage: vi.fn(),
    terminate: vi.fn(),
  });
}
