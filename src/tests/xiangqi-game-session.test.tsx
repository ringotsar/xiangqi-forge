import { describe, it, expect } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { useXiangqiGameSession, type XiangqiGameSession } from '../modules/xiangqi-core/useXiangqiGameSession';
import { SAMPLE_GAMES } from '../modules/board-ui/sample-games';

describe('useXiangqiGameSession Hook', () => {
  const renderSessionHook = (
    options?: Parameters<typeof useXiangqiGameSession>[0],
    callback?: (session: XiangqiGameSession) => void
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
});
