// @vitest-environment happy-dom
/**
 * Guards `MiniPieceToken`'s memoized `piece` object so `PieceArtwork` skips
 * re-rendering when only the captured count changes.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { MiniPieceToken } from '../modules/board-ui/CapturedPiecesCompartment';
import { PIECE_THEMES } from '../modules/board-ui/themes';
import type { PieceTheme } from '../modules/board-ui/themes';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function createSpyTheme(base: PieceTheme): { theme: PieceTheme; getArtworkReads: () => number } {
  let reads = 0;
  const theme: PieceTheme = {
    ...base,
    get redRimColor() {
      reads += 1;
      return base.redRimColor;
    },
  };
  return { theme, getArtworkReads: () => reads };
}

describe('MiniPieceToken PieceArtwork memoization', () => {
  it('skips re-rendering PieceArtwork when only group.count changes, and re-renders when piece type changes', () => {
    const baseTheme = Object.values(PIECE_THEMES)[0];
    if (!baseTheme) throw new Error('expected at least one piece theme');
    const { theme, getArtworkReads } = createSpyTheme(baseTheme);

    const renderToken = (type: 'c' | 'r', count: number) =>
      act(() => {
        root.render(
          <LanguageProvider>
            <MiniPieceToken
              group={{ type, color: 'red', count, value: 4, totalValue: 4 * count }}
              pieceTheme={theme}
            />
          </LanguageProvider>,
        );
      });

    renderToken('c', 1);
    const readsAfterMount = getArtworkReads();
    expect(readsAfterMount).toBeGreaterThan(0);

    // New `group` object forces MiniPieceToken to re-render, but the memoized
    // `piece` identity stays unchanged so PieceArtwork must bail out.
    renderToken('c', 2);
    expect(host.querySelector('[data-testid="captured-count-red-c"]')?.textContent).toBe('2');
    expect(getArtworkReads()).toBe(readsAfterMount);

    // Changing the piece type produces a new `piece` object and re-renders PieceArtwork.
    renderToken('r', 2);
    expect(getArtworkReads()).toBeGreaterThan(readsAfterMount);
  });
});
