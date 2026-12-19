/**
 * Tests PGN-backed game-session state, playback navigation, and move annotation actions.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  useXiangqiGameSession,
  type XiangqiGameSession,
} from '../modules/xiangqi-core/useXiangqiGameSession';
import { GameTerminationReason } from '@xiangqi-forge/core/xiangqi-core';
import { SAMPLE_GAMES } from '../modules/game-database';

describe('useXiangqiGameSession Hook', () => {
  const renderSessionHook = (
    options?: Parameters<typeof useXiangqiGameSession>[0],
    callback?: (session: XiangqiGameSession) => void,
  ): XiangqiGameSession => {
    let capturedSession: XiangqiGameSession | null = null;

    const TestHarness: React.FC = () => {
      const session = useXiangqiGameSession(options);
      capturedSession = session;
      if (callback) {
        callback(session);
      }
      return React.createElement('div', null, `Ply: ${session.currentPly}`);
    };

    ReactDOMServer.renderToString(React.createElement(TestHarness));

    if (!capturedSession) {
      throw new Error('Failed to capture session from TestHarness');
    }
    return capturedSession;
  };

  it('should initialize with default sample game PGN and ply 0', () => {
    const session = renderSessionHook();

    expect(session.currentPly).toBe(0);
    expect(session.isPlaying).toBe(false);
    expect(session.selectedSquare).toBeNull();
    expect(session.totalPlies).toBeGreaterThan(0);
    expect(session.currentTurn).toBe('red');
    expect(session.isInCheck).toBe(false);
    expect(session.legalDestinations).toEqual([]);
    expect(session.lastMove).toBeNull();
  });

  it('should compute currentGame correctly at initial position', () => {
    const session = renderSessionHook();
    const fen = session.currentGame.getFen();
    expect(fen).toContain('w'); // Red to move
    expect(session.currentGame.getTurn()).toBe('red');
  });

  it('should initialize with custom PGN string when provided in options', () => {
    const customPgn = SAMPLE_GAMES[1]?.pgn ?? '';
    const session = renderSessionHook({ initialPgnString: customPgn, defaultPlaybackSpeed: 800 });

    expect(session.playbackSpeed).toBe(800);
    expect(session.parsedPgn.headers['Event']).toBe('Tencent Xiangqi Masters');
  });

  it('preserves repetition history while building replay snapshots from a PGN', () => {
    const horseCycle = ['b1c3', 'b10c8', 'c3b1', 'c8b10'];
    const moves = [...horseCycle, ...horseCycle];
    const pgn = `1. ${moves[0]} ${moves[1]} 2. ${moves[2]} ${moves[3]} 3. ${moves[4]} ${moves[5]} 4. ${moves[6]} ${moves[7]} 1/2-1/2`;
    const session = renderSessionHook({ initialPgnString: pgn, initialPly: moves.length });
    const termination = session.currentGame.getTermination();

    expect(termination?.reason).toBe(GameTerminationReason.REPETITION);
    expect(termination?.isDraw()).toBe(true);
  });

  it('should handle loadPgn cleanly with valid PGN', () => {
    const session = renderSessionHook();

    const targetPgn = SAMPLE_GAMES[2]?.pgn ?? '';
    let successCalled = false;

    const res = session.loadPgn(targetPgn, (parsed) => {
      successCalled = true;
      expect(parsed.mainLine.length).toBeGreaterThan(0);
    });

    expect(res.success).toBe(true);
    expect(res.errors).toEqual([]);
    expect(successCalled).toBe(true);
  });

  it('should handle loadPgn error with malformed PGN containing corrupted initial FEN', () => {
    const session = renderSessionHook();
    const res = session.loadPgn('[FEN "INVALID_CORRUPTED_FEN_123"]');

    expect(res.success).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });

  it('should accurately resolve cached intermediate positions for various plies', () => {
    const sessionInitial = renderSessionHook({ initialPly: 0 });
    expect(sessionInitial.currentPly).toBe(0);
    expect(sessionInitial.lastMove).toBeNull();
    expect(sessionInitial.currentGame.getTurn()).toBe('red');

    // Test intermediate ply 1
    const sessionPly1 = renderSessionHook({ initialPly: 1 });
    expect(sessionPly1.currentPly).toBe(1);
    expect(sessionPly1.currentGame.getTurn()).toBe('black');
    const expectedMove1 = sessionPly1.parsedPgn.mainLine[0]?.move;
    expect(expectedMove1).toBeDefined();
    expect(sessionPly1.lastMove?.from).toEqual(expectedMove1?.from);
    expect(sessionPly1.lastMove?.to).toEqual(expectedMove1?.to);
    expect(sessionPly1.currentGame.getFen()).toBe(expectedMove1?.fenAfter);

    // Test intermediate ply 4
    const sessionPly4 = renderSessionHook({ initialPly: 4 });
    expect(sessionPly4.currentPly).toBe(4);
    const expectedMove4 = sessionPly4.parsedPgn.mainLine[3]?.move;
    expect(expectedMove4).toBeDefined();
    expect(sessionPly4.currentGame.getFen()).toBe(expectedMove4?.fenAfter);
    expect(sessionPly4.currentGame.getTurn()).toBe('red');

    // Test clamping beyond total plies
    const total = sessionInitial.totalPlies;
    const sessionClamped = renderSessionHook({ initialPly: total + 10 });
    const lastNode = sessionClamped.parsedPgn.mainLine[total - 1]?.move;
    expect(sessionClamped.currentGame.getFen()).toBe(lastNode?.fenAfter);
  });
});
