// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'bun:test';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { MobileMoveStrip } from '../modules/board-ui/MobileMoveStrip';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it('marks the selected position and jumps back to the latest ply', () => {
  const mainLine = parsePgn('1. C2=5 H8+7').mainLine;
  expect(mainLine).toHaveLength(2);
  vi.stubGlobal('innerHeight', 844);
  vi.stubGlobal('innerWidth', 390);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onSelectPly = vi.fn();
  try {
    act(() => {
      root.render(
        <LanguageProvider>
          <MobileMoveStrip
            mainLine={mainLine}
            currentPly={1}
            styleMode="traditional"
            onSelectPly={onSelectPly}
          />
        </LanguageProvider>,
      );
    });
    expect(host.querySelector('[aria-current="step"]')?.textContent).toContain(
      mainLine[0]!.move.chinese,
    );
    host.querySelector<HTMLButtonElement>('[data-testid="mobile-move-strip-last"]')!.click();
    expect(onSelectPly).toHaveBeenLastCalledWith(2);
    host.querySelector('button')!.click();
    expect(onSelectPly).toHaveBeenLastCalledWith(0);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('skips re-rendering unchanged MoveChip entries when a new move is appended with a stable onSelectPly', () => {
  const parsed = parsePgn('1. C2=5 H8+7 2. H2+3');
  if (parsed.mainLine.length < 3) throw new Error('expected at least 3 moves');
  const initialLine = parsed.mainLine.slice(0, 2);
  const firstNode = initialLine[0];
  const extraNode = parsed.mainLine[2];
  if (!firstNode || !extraNode) throw new Error('expected move nodes');

  vi.stubGlobal('innerHeight', 844);
  vi.stubGlobal('innerWidth', 390);
  const host = document.createElement('div');
  const root = createRoot(host);
  const onSelectPly = vi.fn();

  const renderStrip = (line: typeof initialLine) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <MobileMoveStrip
            mainLine={line}
            currentPly={1}
            styleMode="traditional"
            onSelectPly={onSelectPly}
          />
        </LanguageProvider>,
      );
    });
  };

  try {
    renderStrip(initialLine);
    const activeChip = () => host.querySelector('[aria-current="step"]');
    expect(activeChip()?.textContent).not.toContain('STALE_CHIP');

    // Mutate chip 1's node in place: if MoveChip bails out on append with stable
    // onSelectPly, the DOM must retain the previous text.
    const originalChinese = firstNode.move.chinese;
    firstNode.move.chinese = 'STALE_CHIP';
    renderStrip([...initialLine, extraNode]);
    expect(activeChip()?.textContent).not.toContain('STALE_CHIP');

    // Immutable replacement changes node identity, so chip 1 must update.
    firstNode.move.chinese = originalChinese;
    renderStrip([
      { ...firstNode, move: { ...firstNode.move, chinese: 'FRESH_CHIP' } },
      ...initialLine.slice(1),
      extraNode,
    ]);
    expect(activeChip()?.textContent).toContain('FRESH_CHIP');
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
