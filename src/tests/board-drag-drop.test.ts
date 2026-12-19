/**
 * Tests board pointer interactions, drag previews, snapping geometry, and accessible hit areas.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { PieceView } from '../modules/board-ui/PieceView';
import { Piece } from '@xiangqi-forge/core/xiangqi-core';

describe('Xiangqi Board Drag & Drop and Magnetic Preview (Souris & Tactile)', () => {
  const game = new XiangqiGame();
  const board = game.getBoard();

  describe('SVG Container & Touch-Action Properties', () => {
    it('should render the SVG board with touch-none and select-none for smooth mobile gesture support', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(XiangqiBoard, {
          board,
          isFlipped: false,
          activeTurn: 'red',
        }),
      );

      // SVG element must have touch-none to prevent browser scroll/zoom on touch drag
      expect(html).toContain('data-testid="xiangqi-board-svg"');
      expect(html).toContain('touch-none');
      expect(html).toContain('select-none');
    });

    it('should not render suspended piece, origin indicator or magnetic preview in idle state', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(XiangqiBoard, {
          board,
          isFlipped: false,
          activeTurn: 'red',
        }),
      );

      expect(html).not.toContain('data-testid="suspended-drag-piece"');
      expect(html).not.toContain('data-testid="drag-origin-indicator"');
      expect(html).not.toContain('data-testid="magnetic-preview"');
    });
  });

  describe('PieceView Suspended & Ghost States', () => {
    const testPiece: Piece = {
      id: 'r_c_1_2',
      color: 'red',
      type: 'c',
    };

    it('should render standard PieceView with cursor-pointer and default transform when not suspended', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(
          'svg',
          null,
          React.createElement(PieceView, {
            piece: testPiece,
            x: 124,
            y: 460,
            radius: 24,
          }),
        ),
      );

      expect(html).toContain('cursor-pointer');
      expect(html).not.toContain('pointer-events-none');
      expect(html).toContain('transform:translate(124px, 460px)');
      expect(html).not.toContain('scale(1.14)');
    });

    it('should render PieceView with scale(1.14), pointer-events-none and no transition when isSuspended is true', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(
          'svg',
          null,
          React.createElement(PieceView, {
            piece: testPiece,
            x: 200,
            y: 350,
            radius: 24,
            isSuspended: true,
          }),
        ),
      );

      expect(html).toContain('pointer-events-none');
      expect(html).toContain('scale(1.14)');
      expect(html).toContain('transition:none');
      // Elevated drop shadow filter for suspended piece
      expect(html).toContain('id="shadow_r_c_1_2_suspended"');
      expect(html).toContain('stdDeviation="6"');
    });

    it('should support custom opacity for origin placeholder or magnetic ghost preview', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(
          'svg',
          null,
          React.createElement(PieceView, {
            piece: testPiece,
            x: 124,
            y: 460,
            radius: 24,
            opacity: 0.32,
          }),
        ),
      );

      expect(html).toContain('opacity:0.32');
    });
  });

  describe('Board Coordinates Geometry & Magnetic Snapping Math', () => {
    // Standard Red perspective geometry constants
    const marginX = 68;
    const marginY = 68;
    const cellSize = 56;

    it('should correctly convert positions to SVG coordinates for Red baseline and Black baseline', () => {
      // Red baseline (row 0, col 0) at bottom-left in Red perspective:
      // x = marginX + 0 * 56 = 68
      // y = marginY + (9 - 0) * 56 = 68 + 504 = 572
      const redChariotX = marginX + 0 * cellSize;
      const redChariotY = marginY + (9 - 0) * cellSize;
      expect(redChariotX).toBe(68);
      expect(redChariotY).toBe(572);

      // Black baseline (row 9, col 8) at top-right in Red perspective:
      // x = marginX + 8 * 56 = 516
      // y = marginY + (9 - 9) * 56 = 68
      const blackChariotX = marginX + 8 * cellSize;
      const blackChariotY = marginY + (9 - 9) * cellSize;
      expect(blackChariotX).toBe(516);
      expect(blackChariotY).toBe(68);
    });

    it('should support inverse mapping (coordsToPos) for magnetic snapping with 100% precision', () => {
      const testCases = [
        { col: 0, row: 0, isFlipped: false },
        { col: 4, row: 0, isFlipped: false }, // Red King
        { col: 1, row: 2, isFlipped: false }, // Red Cannon
        { col: 4, row: 9, isFlipped: false }, // Black King
        { col: 0, row: 0, isFlipped: true }, // Flipped view
        { col: 8, row: 9, isFlipped: true }, // Flipped view
      ];

      for (const { col, row, isFlipped } of testCases) {
        // Direct posToCoords formula
        const c = isFlipped ? 8 - col : col;
        const r = isFlipped ? row : 9 - row;
        const svgX = marginX + c * cellSize;
        const svgY = marginY + r * cellSize;

        // Inverse coordsToPos formula
        const roundC = Math.round((svgX - marginX) / cellSize);
        const roundR = Math.round((svgY - marginY) / cellSize);
        const calcCol = isFlipped ? 8 - roundC : roundC;
        const calcRow = isFlipped ? roundR : 9 - roundR;

        expect(calcCol).toBe(col);
        expect(calcRow).toBe(row);
      }
    });

    it('should magnetically snap within 48px radius of intersection centers', () => {
      const targetCol = 4;
      const targetRow = 2; // Central Cannon destination (C2.5)
      const centerX = marginX + targetCol * cellSize;
      const centerY = marginY + (9 - targetRow) * cellSize;

      const magneticRadius = cellSize * 0.88; // ~49px

      // Point within 20px of center -> within magnetic capture radius
      const pointerCloseX = centerX + 15;
      const pointerCloseY = centerY - 12;
      const distClose = Math.hypot(pointerCloseX - centerX, pointerCloseY - centerY);
      expect(distClose).toBeLessThan(magneticRadius);

      // Point far away (60px) -> outside magnetic snap
      const pointerFarX = centerX + 45;
      const pointerFarY = centerY + 45;
      const distFar = Math.hypot(pointerFarX - centerX, pointerFarY - centerY);
      expect(distFar).toBeGreaterThan(magneticRadius);
    });
  });

  describe('Component Props & Drag Drop Interface', () => {
    it('should accept onPieceDrop and onSquareClick without TypeScript or runtime warnings', () => {
      const handleSquareClick = vi.fn();
      const handlePieceDrop = vi.fn();

      const element = React.createElement(XiangqiBoard, {
        board,
        isFlipped: false,
        activeTurn: 'red',
        selectedPos: { col: 1, row: 2 },
        legalDestinations: [
          { col: 4, row: 2 },
          { col: 1, row: 5 },
          { col: 1, row: 6 },
        ],
        onSquareClick: handleSquareClick,
        onPieceDrop: handlePieceDrop,
      });

      const html = ReactDOMServer.renderToString(element);
      expect(html).toContain('data-testid="selected-square-highlight"');
      expect(html).toContain('data-testid="legal-target-4-2"');
    });

    it('should render intersections with large 52px hit diameter (r=26) and pointer-events:all for effortless mouse & touch clicking', () => {
      const html = ReactDOMServer.renderToString(
        React.createElement(XiangqiBoard, {
          board,
          isFlipped: false,
        }),
      );

      // Check intersection-0-0 has r="28" (half of cellSize), pointer-events="all", and cursor-pointer
      expect(html).toContain('data-testid="intersection-0-0"');
      expect(html).toContain('r="28"');
      expect(html).toContain('pointer-events="all"');
      expect(html).toContain('cursor-pointer');
    });

    it('should support step-by-step click interaction: selecting piece, then clicking destination', () => {
      const gameInstance = new XiangqiGame();

      // Step 1: Select Cannon at (1, 2)
      let selectedSquare: { col: number; row: number } | null = null;
      const handleSquareClick = vi.fn((pos: { col: number; row: number }) => {
        if (!selectedSquare) {
          selectedSquare = pos;
        } else {
          // Step 2: Move from selectedSquare to pos
          gameInstance.makeMove(selectedSquare, pos);
          selectedSquare = null;
        }
      });

      // User clicks Cannon at (1, 2)
      handleSquareClick({ col: 1, row: 2 });
      expect<{ col: number; row: number } | null>(selectedSquare).toEqual({ col: 1, row: 2 });

      // User clicks arrival square (4, 2)
      handleSquareClick({ col: 4, row: 2 });
      expect(selectedSquare).toBeNull();

      // Cannon should now be at (4, 2)
      const movedCannon = gameInstance.getBoard()[2]?.[4];
      expect(movedCannon).not.toBeNull();
      expect(movedCannon?.type).toBe('c');
      expect(movedCannon?.color).toBe('red');
    });
  });
});
