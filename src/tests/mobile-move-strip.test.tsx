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
