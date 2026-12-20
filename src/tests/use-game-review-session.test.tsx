// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { parsePgn, type ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import { LanguageProvider } from '../modules/i18n';
import {
  useGameReviewSession,
  type GameReviewSession,
} from '../modules/game-review/useGameReviewSession';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const SAMPLE_PGN = `[Event "Test"]
[Result "1-0"]

1. C2=5 H8+7 2. H2+3 R9=8 1-0`;

describe('useGameReviewSession', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
  });

  it('sets loading state, annotates moves, guards re-entry, and resets cleanly', async () => {
    const initial = parsePgn(SAMPLE_PGN);
    let session: GameReviewSession | null = null;
    let latestPgn: ParsedPgn = initial;
    const setCurrentPly = vi.fn();
    const onReviewStarted = vi.fn();

    function Harness({ pgn }: { pgn: ParsedPgn }) {
      const [state, setState] = React.useState(pgn);
      latestPgn = state;
      session = useGameReviewSession({
        parsedPgn: state,
        getEvaluations: () => ({}),
        setParsedPgn: setState,
        setCurrentPly,
        onReviewStarted,
      });
      return null;
    }

    act(() => {
      root.render(
        <LanguageProvider>
          <Harness pgn={initial} />
        </LanguageProvider>,
      );
    });

    // Trigger review; calling twice synchronously before the microtask resolves is ignored.
    act(() => {
      session!.startGameReview();
    });
    expect(session!.isReviewLoading).toBe(true);
    act(() => {
      session!.startGameReview();
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(session!.isReviewLoading).toBe(false);
    expect(session!.gameReviewData).not.toBeNull();
    expect(session!.isGameReviewModalOpen).toBe(true);
    expect(session!.isGameReviewBannerVisible).toBe(true);
    expect(latestPgn.mainLine).toHaveLength(initial.mainLine.length);
    expect(setCurrentPly).toHaveBeenCalledWith(0);
    expect(onReviewStarted).toHaveBeenCalledTimes(1);

    act(() => {
      session!.resetGameReview();
    });
    expect(session!.gameReviewData).toBeNull();
    expect(session!.isGameReviewModalOpen).toBe(false);
    expect(session!.isGameReviewBannerVisible).toBe(false);
  });

  it('invokes onReviewStarted without loading when mainLine is empty', () => {
    const empty = parsePgn('');
    let session: GameReviewSession | null = null;
    const onReviewStarted = vi.fn();

    function Harness() {
      const [state, setState] = React.useState(empty);
      session = useGameReviewSession({
        parsedPgn: state,
        getEvaluations: () => ({}),
        setParsedPgn: setState,
        setCurrentPly: vi.fn(),
        onReviewStarted,
      });
      return null;
    }

    act(() => {
      root.render(
        <LanguageProvider>
          <Harness />
        </LanguageProvider>,
      );
    });

    act(() => {
      session!.startGameReview();
    });
    expect(session!.isReviewLoading).toBe(false);
    expect(onReviewStarted).toHaveBeenCalledTimes(1);
  });
});
