// @vitest-environment happy-dom
/**
 * Guards the declaration-order contract of the sessions in `App.tsx`.
 *
 * The component declares its sessions in dependency order (`gameSession` →
 * `engineAnalysis` → `gameModeController` → `gameReviewSession` →
 * `usePgnExport`); the game-mode ↔ game-review pair is wired through
 * `reviewResetRef`/`modeResetRef`, populated in a `useEffect` once both hooks
 * exist. No hook may capture a `const` declared later in the file — passing
 * this test proves the reset callbacks fire in the real app, in a real
 * browser-like environment, without throwing.
 *
 * The smoke test mounts the real `App`, opens the PGN import dialog, loads a
 * different game, and asserts the board follows — the user flow that
 * exercises the reset chain (`resetModeState`, `clearEvalCache`,
 * `resetGameReview`).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import App from '../App';
import { SAMPLE_GAMES } from '../modules/game-database';
import { audioService } from '../modules/audio';
import { opponentEngine } from '../modules/engine/opponent-engine';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.spyOn(audioService, 'play').mockImplementation(() => {});
  vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
  vi.spyOn(opponentEngine, 'requestMove').mockImplementation(() => new Promise(() => {}));
  vi.spyOn(opponentEngine, 'cancel').mockImplementation(() => {});
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

/**
 * Clicks a control and lets a on-demand screen finish arriving.
 *
 * @remarks
 * The board workspace is a `React.lazy` import resolved by the module runner on its
 * own tick, so the click has to wait for the stand-in to disappear before the caller
 * reads the board.
 */
async function click(selector: string): Promise<void> {
  const el = document.querySelector(selector) as HTMLElement | null;
  if (!el) {
    throw new Error(`element not found: ${selector}`);
  }
  await act(async () => {
    el.click();
  });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (!document.querySelector('[data-testid="screen-loading"], [data-testid="windows-loading"]'))
      return;
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
}

/** Sets the value of a React-controlled textarea the way the browser would. */
function setTextareaValue(textarea: HTMLTextAreaElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value',
  )?.set;
  if (!setter) {
    throw new Error('textarea value setter not found');
  }
  act(() => {
    setter.call(textarea, value);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('App session wiring', () => {
  it('renders the landing screen, enters analysis, and loads a different game through the import dialog', async () => {
    act(() => {
      root.render(<App />);
    });

    // Initial boot lands on HomeScreen (D11 / W-15); click Analysis to enter the board workspace.
    expect(document.querySelector('[data-testid="home-screen"]')).not.toBeNull();
    await click('[data-testid="home-action-analysis"]');

    const boardArea = () => document.querySelector('[data-testid="board-area"]');
    expect(boardArea()).not.toBeNull();
    const firstMoveBefore =
      document.querySelector('[data-testid="move-pair-1"]')?.textContent ?? '';
    expect(firstMoveBefore).not.toBe('');

    // Open the PGN import dialog and paste a different game than the default.
    await click('[data-testid="btn-open-import"]');
    expect(document.querySelector('[data-testid="pgn-modal"]')).not.toBeNull();

    const otherGame = SAMPLE_GAMES[1];
    expect(otherGame).toBeDefined();
    const textarea = document.querySelector(
      '[data-testid="pgn-textarea"]',
    ) as HTMLTextAreaElement | null;
    expect(textarea).not.toBeNull();
    setTextareaValue(textarea!, otherGame!.pgn);

    await click('[data-testid="btn-submit-pgn"]');

    // The board shows the freshly loaded game: position back to ply 0, and the
    // first move pair differs from the previously displayed game — without the
    // reset chain (mode state, eval cache, review state) throwing in the
    // cross-session callbacks.
    expect(boardArea()?.getAttribute('data-ply')).toBe('0');
    expect(document.querySelector('[data-testid="move-pair-1"]')?.textContent ?? '').not.toBe(
      firstMoveBefore,
    );
    // The import modal closes on successful load.
    expect(document.querySelector('[data-testid="pgn-modal"]')).toBeNull();
  });

  it('mutes and unmutes from the keyboard, on the screen the user is on', async () => {
    act(() => {
      root.render(<App />);
    });
    expect(document.querySelector('[data-testid="home-screen"]')).not.toBeNull();

    const initial = audioService.getSettings().enabled;
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    });
    expect(audioService.getSettings().enabled).toBe(!initial);

    // A dialog owns the keyboard: the shortcut must not fire behind it.
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    });
    dialog.remove();
    expect(audioService.getSettings().enabled).toBe(!initial);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    });
    expect(audioService.getSettings().enabled).toBe(initial);
  });
});
