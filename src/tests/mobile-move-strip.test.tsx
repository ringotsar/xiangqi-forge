// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'bun:test';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import { MobileMoveStrip } from '../modules/board-ui/MobileMoveStrip';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it('marks the selected position and jumps back to the latest ply', () => {
  const mainLine = parsePgn('1. C2=5 H8+7').mainLine;
  expect(mainLine).toHaveLength(2);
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

describe('MobileMoveStrip permanent band (PMB-04)', () => {
  function mountStrip(options: {
    mainLine: ReturnType<typeof parsePgn>['mainLine'];
    currentPly?: number;
    onOpenMoveList?: () => void;
  }) {
    const host = document.createElement('div');
    const root = createRoot(host);
    const onSelectPly = vi.fn();
    act(() => {
      root.render(
        <LanguageProvider>
          <MobileMoveStrip
            mainLine={options.mainLine}
            currentPly={options.currentPly ?? 0}
            styleMode="traditional"
            onSelectPly={onSelectPly}
            onOpenMoveList={options.onOpenMoveList}
          />
        </LanguageProvider>,
      );
    });
    return {
      host,
      onSelectPly,
      cleanup: () => act(() => root.unmount()),
    };
  }

  it('renders at 320x568 and below the former 740px height gate', () => {
    vi.stubGlobal('innerHeight', 568);
    vi.stubGlobal('innerWidth', 320);
    const { host, cleanup } = mountStrip({
      mainLine: parsePgn('1. C2=5 H8+7').mainLine,
      currentPly: 2,
    });
    try {
      expect(host.querySelector('[data-testid="mobile-move-strip"]')).not.toBeNull();
      expect(host.querySelector('[data-testid="mobile-move-strip-track"]')).not.toBeNull();
    } finally {
      cleanup();
      vi.unstubAllGlobals();
    }
  });

  it('reserves its row at zero moves with only the start-position chip current', () => {
    const { host, cleanup } = mountStrip({ mainLine: [], currentPly: 0 });
    try {
      expect(host.querySelector('[data-testid="mobile-move-strip"]')).not.toBeNull();
      const startChip = host.querySelector('[aria-current="step"]');
      expect(startChip?.textContent?.trim()).not.toBe('');
      // No last-jump button when already at the head.
      expect(host.querySelector('[data-testid="mobile-move-strip-last"]')).toBeNull();
    } finally {
      cleanup();
    }
  });

  it('builds chips from the Button primitive, primary at aria-current, 44px tall, no bg-red-700', () => {
    const { host, cleanup } = mountStrip({
      mainLine: parsePgn('1. C2=5 H8+7').mainLine,
      currentPly: 1,
    });
    try {
      const current = host.querySelector('[aria-current="step"]');
      expect(current?.className).toContain('ui-btn-primary');
      expect(current?.className).toContain('min-h-11');
      const idle = host.querySelectorAll('button');
      expect(Array.from(idle).some((b) => b.className.includes('ui-btn-secondary'))).toBe(true);
      expect(host.innerHTML).not.toContain('bg-red-700');
    } finally {
      cleanup();
    }
  });

  it('opens the full moves list from the leading list button', () => {
    const onOpenMoveList = vi.fn();
    const { host, cleanup } = mountStrip({
      mainLine: parsePgn('1. C2=5').mainLine,
      onOpenMoveList,
    });
    try {
      const listButton = host.querySelector<HTMLButtonElement>(
        '[data-testid="mobile-move-strip-list"]',
      );
      expect(listButton).not.toBeNull();
      listButton!.click();
      expect(onOpenMoveList).toHaveBeenCalledTimes(1);
    } finally {
      cleanup();
    }
  });

  it('scrolls only its inner track (overflow-x-auto + overscroll containment)', () => {
    const { host, cleanup } = mountStrip({
      mainLine: parsePgn('1. C2=5 H8+7 2. H2+3 H9+8 3. C5+2').mainLine,
      currentPly: 5,
    });
    try {
      const track = host.querySelector('[data-testid="mobile-move-strip-track"]');
      expect(track?.className).toContain('overflow-x-auto');
      expect(track?.className).toContain('overscroll-x-contain');
    } finally {
      cleanup();
    }
  });
});

it('is inert while paused so the history cannot be browsed mid-pause', () => {
  const mainLine = parsePgn('1. C2=5').mainLine;
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => {
      root.render(
        <LanguageProvider>
          <MobileMoveStrip
            mainLine={mainLine}
            currentPly={1}
            styleMode="traditional"
            onSelectPly={vi.fn()}
            isPaused
          />
        </LanguageProvider>,
      );
    });
    expect(host.querySelector('[data-testid="mobile-move-strip"]')?.hasAttribute('inert')).toBe(
      true,
    );
  } finally {
    act(() => root.unmount());
  }
});
