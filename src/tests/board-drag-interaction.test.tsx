// @vitest-environment happy-dom
/**
 * Exercises the board's real pointer handlers after moving their state machine
 * into useBoardDrag. Geometry-only tests cannot catch broken event wiring.
 *
 * @packageDocumentation
 */
import { act, useState } from 'react';
import type { ComponentProps, PointerEvent as ReactPointerEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { PieceView } from '../modules/board-ui/PieceView';
import { useBoardDrag } from '../modules/board-ui/useBoardDrag';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { audioService } from '../modules/audio';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const FROM = { col: 1, row: 2 }; // Red cannon
const TO = { col: 4, row: 2 }; // The central file
// PMB-03: default margin is 36, so board points sit 32 units closer to the
// origin than under the former margin of 68 (col x = 36 + col*56, row y = 36 + (9-row)*56).
const source = { x: 92, y: 428 };
const destination = { x: 260, y: 428 };

type BoardOptions = Partial<ComponentProps<typeof XiangqiBoard>>;
let host: HTMLDivElement;
let root: Root;

function get<T extends Element>(selector: string): T {
  const element = host.querySelector<T>(selector);
  if (!element) throw new Error(`missing element: ${selector}`);
  return element;
}

function mount(options: BoardOptions = {}) {
  const board = options.board ?? new XiangqiGame().getBoard();
  const onSquareClick = vi.fn();
  const onPieceDrop = vi.fn();
  act(() => {
    root.render(
      <XiangqiBoard
        board={board}
        showCapturedPieces={false}
        onSquareClick={onSquareClick}
        onPieceDrop={onPieceDrop}
        {...options}
      />,
    );
  });
  const svg = get<SVGSVGElement>('[data-testid="xiangqi-board-svg"]');
  const viewBox = svg.viewBox.baseVal;
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, viewBox.width, viewBox.height),
  );
  const capture = vi.spyOn(svg, 'setPointerCapture').mockImplementation(() => {});
  const release = vi.spyOn(svg, 'releasePointerCapture').mockImplementation(() => {});
  const piece = board[FROM.row]?.[FROM.col];
  if (!piece) throw new Error('red cannon missing');
  const cannon = get<SVGGElement>(`[data-piece-id="${piece.id}"]`);
  return { svg, cannon, onSquareClick, onPieceDrop, capture, release };
}

function pointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  position: { x: number; y: number },
  options: { pointerType?: string; pointerId?: number; button?: number } = {},
) {
  act(() => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: options.pointerId ?? 7,
        pointerType: options.pointerType ?? 'mouse',
        button: options.button ?? 0,
        clientX: position.x,
        clientY: position.y,
      }),
    );
  });
}

beforeEach(() => {
  vi.spyOn(audioService, 'ensureAudioContext').mockReturnValue(null);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useBoardDrag integrated with XiangqiBoard', () => {
  it('preselects on mouse drag, snaps and drops on a legal square, then hides the overlays', () => {
    const { svg, cannon, onSquareClick, onPieceDrop, capture, release } = mount({
      legalDestinations: [TO],
    });
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', { x: 96, y: 428 }); // Below the 5px mouse threshold.
    expect(capture).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="suspended-drag-piece"]')).toBeNull();

    pointer(svg, 'pointermove', destination);
    expect(capture).toHaveBeenCalledExactlyOnceWith(7);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(get('[data-testid="drag-origin-indicator"]')).toBeTruthy();
    expect(get('[data-testid="magnetic-target-legal"]')).toBeTruthy();
    expect(get('[data-testid="magnetic-ghost-piece"]')).toBeTruthy();
    expect(get('[data-testid="suspended-drag-piece"]')).toBeTruthy();
    expect(cannon.style.opacity).toBe('0.32');

    pointer(svg, 'pointerup', destination);
    expect(release).toHaveBeenCalledExactlyOnceWith(7);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);
    expect(host.querySelector('[data-testid="suspended-drag-piece"]')).toBeNull();
    expect(host.querySelector('[data-testid="magnetic-preview"]')).toBeNull();
  });

  it('protects a touch tap from tremor and lifts the piece 44px above the finger while dragging', () => {
    const { svg, cannon, onSquareClick, onPieceDrop, capture } = mount({ legalDestinations: [TO] });
    pointer(cannon, 'pointerdown', source, { pointerType: 'touch' });
    pointer(svg, 'pointermove', { x: 92, y: 436 }, { pointerType: 'touch' }); // 8 < 10px.
    expect(capture).not.toHaveBeenCalled();

    const fingerPosition = { x: 260, y: 456 };
    pointer(svg, 'pointermove', fingerPosition, { pointerType: 'touch' });
    expect(get('[data-testid="magnetic-target-legal"]')).toBeTruthy();
    expect(get<SVGGElement>('[data-testid="suspended-drag-piece"]').style.transform).toBe(
      'translate(260px, 412px)',
    );
    pointer(svg, 'pointerup', fingerPosition, { pointerType: 'touch' });
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);
  });

  it('previews illegal destinations without dropping or showing a ghost piece', () => {
    const { svg, cannon, onSquareClick, onPieceDrop } = mount({
      legalDestinations: [{ col: 1, row: 1 }],
    });
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', destination);
    expect(get('[data-testid="magnetic-target-illegal"]')).toBeTruthy();
    expect(host.querySelector('[data-testid="magnetic-ghost-piece"]')).toBeNull();
    pointer(svg, 'pointerup', destination);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('renders a capture preview when the destination has an opposing piece', () => {
    const board = new XiangqiGame().getBoard().map((row) => [...row]);
    board[TO.row]![TO.col] = board[9]![1]!;
    const { svg, cannon, onPieceDrop } = mount({ board, legalDestinations: [TO] });
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', destination);
    expect(get('[data-testid="magnetic-target-capture"]')).toBeTruthy();
    expect(get<SVGGElement>('[data-testid="magnetic-ghost-piece"]').style.opacity).toBe('0.65');
    pointer(svg, 'pointerup', destination);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);
  });

  it('keeps a piece selected on an origin drop, and cleans up after pointer cancellation', () => {
    const { svg, cannon, onSquareClick, onPieceDrop, release } = mount({ legalDestinations: [TO] });
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', { x: 107, y: 428 });
    expect(get('[data-testid="magnetic-target-home"]')).toBeTruthy();
    pointer(svg, 'pointerup', { x: 107, y: 428 });
    expect(onPieceDrop).not.toHaveBeenCalled();
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);

    pointer(cannon, 'pointerdown', source, { pointerId: 8 });
    pointer(svg, 'pointermove', destination, { pointerId: 8 });
    pointer(svg, 'pointercancel', destination, { pointerId: 8 });
    expect(release).toHaveBeenCalledWith(8);
    expect(host.querySelector('[data-testid="suspended-drag-piece"]')).toBeNull();
    pointer(svg, 'pointerup', destination, { pointerId: 8 });
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('does not drag the opponent piece but still treats its tap as a square click', () => {
    const board = new XiangqiGame().getBoard();
    const { svg, onSquareClick, onPieceDrop, capture } = mount({ board, activeTurn: 'red' });
    const blackHorseId = board[9]?.[1]?.id;
    if (!blackHorseId) throw new Error('black horse missing');
    const blackHorse = get<SVGGElement>(`[data-piece-id="${blackHorseId}"]`);
    pointer(blackHorse, 'pointerdown', { x: 92, y: 36 });
    pointer(svg, 'pointermove', destination);
    expect(capture).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="suspended-drag-piece"]')).toBeNull();
    pointer(svg, 'pointerup', destination);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith({ col: 1, row: 9 });
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('leaves the piece suspended without a magnetic target if the pointer is outside the board', () => {
    const { svg, cannon, onSquareClick, onPieceDrop } = mount({ legalDestinations: [TO] });
    const outside = { x: -200, y: -200 };
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', outside);
    expect(get('[data-testid="suspended-drag-piece"]')).toBeTruthy();
    expect(host.querySelector('[data-testid="magnetic-preview"]')).toBeNull();
    pointer(svg, 'pointerup', outside);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('uses the legal destinations published by the parent after drag selection', () => {
    const board = new XiangqiGame().getBoard();
    const onSquareClick = vi.fn();
    const onPieceDrop = vi.fn();
    function Harness() {
      const [selected, setSelected] = useState<{ col: number; row: number } | null>(null);
      return (
        <XiangqiBoard
          board={board}
          showCapturedPieces={false}
          selectedPos={selected}
          legalDestinations={selected ? [TO] : [{ col: 1, row: 1 }]}
          onSquareClick={(pos) => {
            onSquareClick(pos);
            setSelected(pos);
          }}
          onPieceDrop={onPieceDrop}
        />
      );
    }
    act(() => root.render(<Harness />));
    const svg = get<SVGSVGElement>('[data-testid="xiangqi-board-svg"]');
    const viewBox = svg.viewBox.baseVal;
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, viewBox.width, viewBox.height),
    );
    const cannon = get<SVGGElement>(`[data-piece-id="${board[FROM.row]![FROM.col]!.id}"]`);
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', destination);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(get('[data-testid="magnetic-target-legal"]')).toBeTruthy();
    pointer(svg, 'pointerup', destination);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);
  });

  it('ignores non-primary mouse buttons and wrong pointer IDs', () => {
    const { svg, cannon, onSquareClick, onPieceDrop, capture } = mount({ legalDestinations: [TO] });
    pointer(cannon, 'pointerdown', source, { button: 2 });
    pointer(svg, 'pointermove', destination);
    pointer(svg, 'pointerup', destination);
    expect(onSquareClick).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();

    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', destination, { pointerId: 99 });
    pointer(svg, 'pointerup', destination, { pointerId: 99 });
    expect(capture).not.toHaveBeenCalled();
    pointer(svg, 'pointerup', source);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(FROM);
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('turns clean clicks into one callback and suppresses their delayed native click', () => {
    vi.useFakeTimers();
    const { svg, onSquareClick, onPieceDrop } = mount();
    const emptySquare = get<SVGCircleElement>('[data-testid="intersection-4-4"]');
    const point = { x: 292, y: 348 };
    pointer(emptySquare, 'pointerdown', point);
    pointer(svg, 'pointerup', point);
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith({ col: 4, row: 4 });
    act(() => emptySquare.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(onSquareClick).toHaveBeenCalledTimes(1);
    expect(onPieceDrop).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(151));
    act(() => emptySquare.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(onSquareClick).toHaveBeenCalledTimes(2);
  });

  it('maps scaled coordinates after flipping the board and changing its margins', () => {
    const { svg, cannon, onPieceDrop } = mount({
      isFlipped: true,
      marginX: 80,
      marginY: 50,
      legalDestinations: [TO],
    });
    // ViewBox 608×604 is shown at half-size and offset in the viewport.
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 10, 304, 302));
    const flippedSource = { x: 256, y: 91 };
    const flippedTarget = { x: 172, y: 91 };
    pointer(cannon, 'pointerdown', flippedSource);
    pointer(svg, 'pointermove', flippedTarget);
    const tether = get<SVGLineElement>('[data-testid="magnetic-tether-line"]');
    expect(tether.getAttribute('x1')).toBe('304');
    expect(tether.getAttribute('y1')).toBe('162');
    pointer(svg, 'pointerup', flippedTarget);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);
  });

  it('retains both the L-shaped horse animation and its pointer handler after a move', () => {
    const board = new XiangqiGame().getBoard();
    const horse = board[0]?.[1];
    if (!horse) throw new Error('red horse missing');
    const horseId = horse.id;
    const { svg, onSquareClick, onPieceDrop } = mount({ board });
    const initialNode = get<SVGGElement>(`[data-piece-id="${horseId}"]`);

    const from = { col: 1, row: 0 };
    const to = { col: 2, row: 2 };
    const movedBoard = board.map((row) => [...row]);
    movedBoard[from.row]![from.col] = null;
    movedBoard[to.row]![to.col] = horse;
    act(() => {
      root.render(
        <XiangqiBoard
          board={movedBoard}
          lastMove={{ from, to, piece: horse }}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const movedNode = get<SVGGElement>(`[data-piece-id="${horseId}"]`);
    expect(movedNode).toBe(initialNode);
    expect(movedNode.classList.contains('xiangqi-piece-horse-l-b')).toBe(true);
    expect(movedNode.style.getPropertyValue('--horse-from-x')).toBe('92px');
    expect(movedNode.style.getPropertyValue('--horse-from-y')).toBe('540px');
    expect(movedNode.style.getPropertyValue('--horse-pivot-x')).toBe('92px');
    expect(movedNode.style.getPropertyValue('--horse-pivot-y')).toBe('484px');
    expect(movedNode.style.getPropertyValue('--horse-to-x')).toBe('148px');
    expect(movedNode.style.getPropertyValue('--horse-to-y')).toBe('428px');

    pointer(movedNode, 'pointerdown', { x: 148, y: 428 });
    pointer(svg, 'pointerup', { x: 148, y: 428 });
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(to);
  });

  it('drags the piece of the current board after a move, not the one its handlers captured', () => {
    // `useBoardDrag` keeps stable per-square handlers that read the latest piece from
    // `boardRef` on `pointerdown`. After a move, dragging from the destination square must
    // pick up the moved piece instead of seeing the old empty square.
    const board = new XiangqiGame().getBoard();
    const cannon = board[FROM.row]?.[FROM.col];
    if (!cannon) throw new Error('red cannon missing');
    const { svg, capture, onSquareClick, onPieceDrop } = mount({ board }); // TO is empty here.

    const movedBoard = board.map((row) => [...row]);
    const fromRow = movedBoard[FROM.row];
    const toRow = movedBoard[TO.row];
    if (!fromRow || !toRow) throw new Error('expected board rows');
    fromRow[FROM.col] = null;
    toRow[TO.col] = cannon;
    act(() => {
      root.render(
        <XiangqiBoard
          board={movedBoard}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const moved = get<SVGGElement>(`[data-piece-id="${cannon.id}"]`);
    pointer(moved, 'pointerdown', destination);
    pointer(svg, 'pointermove', { x: 316, y: 428 }); // One file to the right: column 5.
    expect(capture).toHaveBeenCalledExactlyOnceWith(7);
    expect(
      get<SVGCircleElement>('[data-testid="drag-origin-indicator"] circle').getAttribute('cx'),
    ).toBe('260');
    expect(
      get('[data-testid="suspended-drag-piece"]').querySelector(`[data-piece-id="${cannon.id}"]`),
    ).not.toBeNull();
    expect(moved.style.opacity).toBe('0.32');

    pointer(svg, 'pointerup', { x: 316, y: 428 });
    // The drag preselected its origin square (TO, where the cannon now stands) and dropped there.
    expect(onSquareClick).toHaveBeenCalledExactlyOnceWith(TO);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(TO, { col: 5, row: 2 });
  });

  it('animates cannon jump with parabolic trajectory and proportional scale strictly on capture', () => {
    const board = new XiangqiGame().getBoard();
    const cannon = board[2]?.[1];
    if (!cannon) throw new Error('red cannon missing');
    const cannonId = cannon.id;
    const enemyPiece = board[6]?.[4];
    if (!enemyPiece) throw new Error('enemy piece missing');

    const { onSquareClick, onPieceDrop } = mount({ board });
    const initialNode = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);

    // 1. Horizontal capture: (1, 2) -> (5, 2)
    const fromH = { col: 1, row: 2 };
    const toH = { col: 5, row: 2 };
    const movedBoardH = board.map((row) => [...row]);
    movedBoardH[fromH.row]![fromH.col] = null;
    movedBoardH[toH.row]![toH.col] = cannon;

    act(() => {
      root.render(
        <XiangqiBoard
          board={movedBoardH}
          lastMove={{ from: fromH, to: toH, piece: cannon, captured: enemyPiece }}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const movedNodeH = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);
    expect(movedNodeH).toBe(initialNode);
    expect(
      movedNodeH.classList.contains('xiangqi-piece-cannon-jump-a') ||
        movedNodeH.classList.contains('xiangqi-piece-cannon-jump-b'),
    ).toBe(true);

    // Convention A: horizontal capture vaults towards top of screen (-Y in SVG coords)
    const fromY = Number.parseFloat(movedNodeH.style.getPropertyValue('--cannon-from-y'));
    const apexY = Number.parseFloat(movedNodeH.style.getPropertyValue('--cannon-apex-y'));
    expect(apexY).toBeLessThan(fromY);
    expect(movedNodeH.style.getPropertyValue('--cannon-apex-scale')).toBe('1.2');
    expect(movedNodeH.style.getPropertyValue('--cannon-w1-scale')).toBe('1.15');
    expect(movedNodeH.style.getPropertyValue('--cannon-w2-scale')).toBe('1.15');

    // 2. Vertical capture: (1, 2) -> (1, 6)
    const fromV = { col: 1, row: 2 };
    const toV = { col: 1, row: 6 };
    const movedBoardV = board.map((row) => [...row]);
    movedBoardV[fromV.row]![fromV.col] = null;
    movedBoardV[toV.row]![toV.col] = cannon;

    act(() => {
      root.render(
        <XiangqiBoard
          board={movedBoardV}
          lastMove={{ from: fromV, to: toV, piece: cannon, captured: enemyPiece }}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const movedNodeV = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);
    expect(
      movedNodeV.classList.contains('xiangqi-piece-cannon-jump-a') ||
        movedNodeV.classList.contains('xiangqi-piece-cannon-jump-b'),
    ).toBe(true);

    // Ascending vertical capture (row 2 to row 6, towards top of screen) vaults towards LEFT (-X in SVG coords)
    const fromX = Number.parseFloat(movedNodeV.style.getPropertyValue('--cannon-from-x'));
    const apexX = Number.parseFloat(movedNodeV.style.getPropertyValue('--cannon-apex-x'));
    expect(apexX).toBeLessThan(fromX);

    // 3. Descending vertical capture: (1, 6) -> (1, 2) also vaults towards LEFT (-X in SVG coords)
    act(() => {
      root.render(
        <XiangqiBoard
          board={board}
          lastMove={{ from: toV, to: fromV, piece: cannon, captured: enemyPiece }}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const movedNodeDesc = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);
    const fromXDesc = Number.parseFloat(movedNodeDesc.style.getPropertyValue('--cannon-from-x'));
    const apexXDesc = Number.parseFloat(movedNodeDesc.style.getPropertyValue('--cannon-apex-x'));
    expect(apexXDesc).toBeLessThan(fromXDesc);
  });

  it('animates standard linear slide without cannon jump class for non-capture cannon moves', () => {
    const board = new XiangqiGame().getBoard();
    const cannon = board[2]?.[1];
    if (!cannon) throw new Error('red cannon missing');
    const cannonId = cannon.id;

    const { onSquareClick, onPieceDrop } = mount({ board });
    const initialNode = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);

    // Normal move without capture: (1, 2) -> (4, 2)
    const from = { col: 1, row: 2 };
    const to = { col: 4, row: 2 };
    const movedBoard = board.map((row) => [...row]);
    movedBoard[from.row]![from.col] = null;
    movedBoard[to.row]![to.col] = cannon;

    act(() => {
      root.render(
        <XiangqiBoard
          board={movedBoard}
          lastMove={{ from, to, piece: cannon, captured: undefined }}
          showCapturedPieces={false}
          onSquareClick={onSquareClick}
          onPieceDrop={onPieceDrop}
        />,
      );
    });

    const movedNode = get<SVGGElement>(`[data-piece-id="${cannonId}"]`);
    expect(movedNode).toBe(initialNode);
    expect(movedNode.classList.contains('xiangqi-piece-cannon-jump-a')).toBe(false);
    expect(movedNode.classList.contains('xiangqi-piece-cannon-jump-b')).toBe(false);
    expect(movedNode.classList.contains('xiangqi-piece-moving')).toBe(true);
  });

  it('falls back to the second square-click callback when no drop callback is provided', () => {
    const { svg, cannon, onSquareClick, onPieceDrop } = mount({
      legalDestinations: [TO],
      onPieceDrop: undefined,
    });
    pointer(cannon, 'pointerdown', source);
    pointer(svg, 'pointermove', destination);
    pointer(svg, 'pointerup', destination);
    expect(onSquareClick.mock.calls).toEqual([[FROM], [TO]]);
    expect(onPieceDrop).not.toHaveBeenCalled();
  });

  it('extends the piece hover/hit circle to match the r=28 intersection target, excluding suspended previews', () => {
    const { svg, cannon, capture, onPieceDrop } = mount({ legalDestinations: [TO] });
    const intersection = get<SVGCircleElement>(
      `[data-testid="intersection-${FROM.col}-${FROM.row}"]`,
    );
    const hitCircle = cannon.querySelector<SVGCircleElement>(':scope > circle[fill="transparent"]');

    expect(hitCircle).not.toBeNull();
    expect(hitCircle?.getAttribute('r')).toBe(intersection.getAttribute('r'));
    expect(hitCircle?.getAttribute('r')).toBe('28');
    expect(hitCircle?.getAttribute('pointer-events')).toBe('all');

    // Dragging directly from the transparent r=28 hit circle picks up the piece cleanly.
    if (!hitCircle) throw new Error('expected transparent hit circle on piece');
    pointer(hitCircle, 'pointerdown', source);
    pointer(svg, 'pointermove', destination);
    expect(capture).toHaveBeenCalledExactlyOnceWith(7);

    const suspended = get<SVGGElement>('[data-testid="suspended-drag-piece"]');
    expect(suspended.querySelector('circle[fill="transparent"]')).toBeNull();

    pointer(svg, 'pointerup', destination);
    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith(FROM, TO);

    // Captured pieces must also omit the transparent hit circle.
    const board = new XiangqiGame().getBoard();
    const capturedPiece = board[FROM.row]?.[FROM.col];
    if (!capturedPiece) throw new Error('red cannon missing');
    act(() => {
      root.render(
        <svg viewBox="0 0 584 640">
          <PieceView piece={capturedPiece} x={124} y={460} radius={24} hitRadius={28} isCaptured />
        </svg>,
      );
    });
    const capturedNode = get<SVGGElement>(`[data-piece-id="${capturedPiece.id}"]`);
    expect(capturedNode.querySelector('circle[fill="transparent"]')).toBeNull();
  });
});

// The per-square handler map is the load-bearing piece of the board memoization: rebuilding it
// on every render would hand every `PieceView` fresh handler identities and defeat the memo on
// each clock tick and drag frame, with no functional test failing. Lock the identity contract.
const PROBE_CELL = 56;
const probePosToCoords = (col: number, row: number) => ({
  x: 68 + col * PROBE_CELL,
  y: 68 + (9 - row) * PROBE_CELL,
});
const probeCoordsToPos = (x: number, y: number) => ({
  col: Math.round((x - 68) / PROBE_CELL),
  row: 9 - Math.round((y - 68) / PROBE_CELL),
});

function HandlerProbe({
  board,
  onSquareClick,
  onPieceDrop,
  captured,
  latestDrag,
}: {
  board: ComponentProps<typeof XiangqiBoard>['board'];
  onSquareClick: BoardOptions['onSquareClick'];
  onPieceDrop: BoardOptions['onPieceDrop'];
  captured: { onClick: () => void; onPointerDown: (e: ReactPointerEvent<SVGElement>) => void }[];
  latestDrag: {
    dragState: ReturnType<typeof useBoardDrag>['dragState'];
    handleBoardPointerMove: ReturnType<typeof useBoardDrag>['handleBoardPointerMove'];
    handleBoardPointerUp: ReturnType<typeof useBoardDrag>['handleBoardPointerUp'];
  };
}) {
  const { handlersFor, dragState, handleBoardPointerMove, handleBoardPointerUp } = useBoardDrag({
    board,
    activeTurn: 'red',
    legalDestinations: undefined,
    onSquareClick,
    onPieceDrop,
    width: 584,
    height: 640,
    cellSize: PROBE_CELL,
    posToCoords: probePosToCoords,
    coordsToPos: probeCoordsToPos,
  });
  captured.push(handlersFor(TO.col, TO.row));
  latestDrag.dragState = dragState;
  latestDrag.handleBoardPointerMove = handleBoardPointerMove;
  latestDrag.handleBoardPointerUp = handleBoardPointerUp;
  return null;
}

describe('useBoardDrag handler stability', () => {
  it('keeps per-square handlers identical across board changes and reads the latest piece on pointerdown', () => {
    const board = new XiangqiGame().getBoard();
    const cannon = board[FROM.row]?.[FROM.col];
    if (!cannon) throw new Error('red cannon missing');
    const onSquareClick = vi.fn();
    const onPieceDrop = vi.fn();
    const captured: {
      onClick: () => void;
      onPointerDown: (e: ReactPointerEvent<SVGElement>) => void;
    }[] = [];
    const latestDrag: {
      dragState: ReturnType<typeof useBoardDrag>['dragState'];
      handleBoardPointerMove: ReturnType<typeof useBoardDrag>['handleBoardPointerMove'];
      handleBoardPointerUp: ReturnType<typeof useBoardDrag>['handleBoardPointerUp'];
    } = {
      dragState: null,
      handleBoardPointerMove: () => {},
      handleBoardPointerUp: () => {},
    };
    const renderProbe = (nextBoard: typeof board) =>
      act(() => {
        root.render(
          <HandlerProbe
            board={nextBoard}
            onSquareClick={onSquareClick}
            onPieceDrop={onPieceDrop}
            captured={captured}
            latestDrag={latestDrag}
          />,
        );
      });

    const dragToCheckPiece = (handler: (e: ReactPointerEvent<SVGElement>) => void) => {
      act(() => {
        handler({
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          clientX: 0,
          clientY: 0,
        } as ReactPointerEvent<SVGElement>);
      });
      act(() => {
        latestDrag.handleBoardPointerMove({
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 20,
          clientY: 0,
        } as ReactPointerEvent<SVGSVGElement>);
      });
      const dragged = latestDrag.dragState?.piece ?? null;
      act(() => {
        latestDrag.handleBoardPointerUp({
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 20,
          clientY: 0,
        } as ReactPointerEvent<SVGSVGElement>);
      });
      return dragged;
    };

    renderProbe(board);
    renderProbe(board);
    expect(captured).toHaveLength(2);
    const firstHandler = captured[0];
    if (!firstHandler) throw new Error('expected captured square handler');
    expect(captured[1]).toBe(firstHandler);
    expect(dragToCheckPiece(firstHandler.onPointerDown)).toBeNull();

    // New board snapshot: handler identity stays the same, yet reads the moved piece.
    const movedBoard = board.map((row) => [...row]);
    const fromRow = movedBoard[FROM.row];
    const toRow = movedBoard[TO.row];
    if (!fromRow || !toRow) throw new Error('expected board rows');
    fromRow[FROM.col] = null;
    toRow[TO.col] = cannon;
    renderProbe(movedBoard);
    expect(captured[captured.length - 1]).toBe(firstHandler);
    expect(dragToCheckPiece(firstHandler.onPointerDown)).toBe(cannon);

    // In-place mutation of the same board array: still reads the fresh piece.
    const otherCannon = movedBoard[FROM.row]?.[7];
    if (!otherCannon) throw new Error('second red cannon missing');
    toRow[TO.col] = otherCannon;
    expect(dragToCheckPiece(firstHandler.onPointerDown)).toBe(otherCannon);
  });
});

// Same contract one level down: `PieceView` is memoized so a clock tick re-rendering the board
// must not re-render unchanged pieces. A bailout is only observable from outside through a
// probe: mutating the piece object in place (never done by app code, which replaces boards)
// stays invisible while the shallow comparison holds, then shows up as soon as a prop changes.
describe('PieceView memoization', () => {
  it('skips re-rendering a piece whose props are unchanged, and re-renders when one changes', () => {
    const board = new XiangqiGame().getBoard();
    const cannon = board[FROM.row]?.[FROM.col];
    if (!cannon) throw new Error('red cannon missing');
    const onClick = () => {};
    const onPointerDown = () => {};
    const pieceType = () =>
      host.querySelector(`[data-piece-id="${cannon.id}"]`)?.getAttribute('data-piece-type');
    const renderPiece = (x: number) =>
      act(() => {
        root.render(
          <svg viewBox="0 0 584 640">
            <PieceView
              piece={cannon}
              x={x}
              y={460}
              radius={24}
              onClick={onClick}
              onPointerDown={onPointerDown}
            />
          </svg>,
        );
      });

    renderPiece(124);
    expect(pieceType()).toBe('c');

    const originalType = cannon.type;
    cannon.type = 'r';
    renderPiece(124);
    expect(pieceType()).toBe('c');

    renderPiece(180);
    expect(pieceType()).toBe('r');
    cannon.type = originalType;
  });
});
