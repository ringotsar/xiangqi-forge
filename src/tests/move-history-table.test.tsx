// @vitest-environment happy-dom
/**
 * Guards the custom memo comparator of `MoveHistoryRow` by exercising immutable
 * move annotations through `MoveHistoryTable`.
 *
 * @packageDocumentation
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { parsePgn, type PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import { MoveHistoryTable } from '../modules/board-ui/MoveHistoryTable';
import { SAMPLE_GAMES } from '../modules/game-database';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

function AnnotatedHistoryHarness({ initialLine }: { initialLine: PgnMoveNode[] }) {
  const [mainLine, setMainLine] = useState(initialLine);
  const [currentPly, setCurrentPly] = useState(1);

  const handleAnnotateMove = (ply: number, glyph: string | null) => {
    setMainLine((prev) =>
      prev.map((node) => (node.ply === ply ? { ...node, nags: glyph ? [glyph] : [] } : node)),
    );
  };

  return (
    <LanguageProvider>
      <MoveHistoryTable
        mainLine={mainLine}
        currentPly={currentPly}
        styleMode="traditional"
        onSelectPly={setCurrentPly}
        onAnnotateMove={handleAnnotateMove}
      />
    </LanguageProvider>
  );
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe('MoveHistoryRow memo comparator', () => {
  it('re-renders the annotated move row when a glyph is added and cleared', () => {
    const sample = SAMPLE_GAMES[0];
    if (!sample) throw new Error('expected default sample game');
    const parsed = parsePgn(sample.pgn);

    act(() => {
      root.render(<AnnotatedHistoryHarness initialLine={parsed.mainLine} />);
    });

    const firstRedMove = () => host.querySelector<HTMLButtonElement>('[data-testid="move-red-1"]');
    expect(firstRedMove()).not.toBeNull();
    expect(firstRedMove()?.textContent).not.toContain('!');

    const bestButton = host.querySelector<HTMLButtonElement>('[data-testid="btn-glyph-best"]');
    if (!bestButton) throw new Error('missing btn-glyph-best');
    act(() => {
      bestButton.click();
    });
    expect(firstRedMove()?.textContent).toContain('!');

    const clearButton = host.querySelector<HTMLButtonElement>('[data-testid="btn-glyph-clear"]');
    if (!clearButton) throw new Error('missing btn-glyph-clear');
    act(() => {
      clearButton.click();
    });
    expect(firstRedMove()?.textContent).not.toContain('!');
  });
});
