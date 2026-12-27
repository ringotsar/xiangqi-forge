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

  it('skips re-rendering unchanged rows when another row is annotated or a move is appended', () => {
    const sample = SAMPLE_GAMES[0];
    if (!sample) throw new Error('expected default sample game');
    const parsed = parsePgn(sample.pgn);
    if (parsed.mainLine.length < 5) throw new Error('expected at least 5 moves in sample game');

    const initialLine = parsed.mainLine.slice(0, 4);
    const extraNode = parsed.mainLine[4];
    const rowTwoRed = initialLine[2];
    if (!extraNode || !rowTwoRed) throw new Error('expected move nodes for ply 3 and 5');

    const noop = () => undefined;
    const renderLine = (line: PgnMoveNode[]) => {
      act(() => {
        root.render(
          <LanguageProvider>
            <MoveHistoryTable
              mainLine={line}
              currentPly={1}
              styleMode="traditional"
              onSelectPly={noop}
              onAnnotateMove={noop}
            />
          </LanguageProvider>,
        );
      });
    };

    const moveRed1 = () => host.querySelector<HTMLButtonElement>('[data-testid="move-red-1"]');
    const moveRed2 = () => host.querySelector<HTMLButtonElement>('[data-testid="move-red-2"]');

    renderLine(initialLine);
    expect(moveRed2()?.textContent).not.toContain('STALE_PROBE');

    // Mutate row 2's node in place: if its custom memo comparator bails out properly when
    // row 1 is annotated or a new move is appended, the DOM must keep the old text.
    const originalChinese = rowTwoRed.move.chinese;
    rowTwoRed.move.chinese = 'STALE_PROBE';

    const firstRed = initialLine[0];
    if (!firstRed) throw new Error('expected move node for ply 1');
    const annotatedLine = initialLine.map((node) =>
      node.ply === firstRed.ply ? { ...node, nags: ['!'] } : node,
    );
    renderLine(annotatedLine);
    expect(moveRed1()?.textContent).toContain('!');
    expect(moveRed2()?.textContent).not.toContain('STALE_PROBE');

    // Appending a new move rebuilds every pair wrapper, yet row 2 keeps the same node ref.
    renderLine([...annotatedLine, extraNode]);
    expect(moveRed2()?.textContent).not.toContain('STALE_PROBE');

    // Immutable replacement changes the node ref, so row 2 must re-render with the fresh text.
    rowTwoRed.move.chinese = originalChinese;
    renderLine([
      ...annotatedLine.map((node) =>
        node.ply === rowTwoRed.ply
          ? { ...node, move: { ...node.move, chinese: 'FRESH_MOVE' } }
          : node,
      ),
      extraNode,
    ]);
    expect(moveRed2()?.textContent).toContain('FRESH_MOVE');
  });
});
