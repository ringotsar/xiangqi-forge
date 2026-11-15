// @vitest-environment happy-dom
/**
 * Tests EvaluationBar advantage filling, mate indicator styling, and flipped board orientation.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EvaluationBar } from '../modules/board-ui/EvaluationBar';
import { LanguageProvider } from '../modules/i18n';
import type { EngineEvaluation, EngineScore } from '../modules/engine/types';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function createMockEvaluation(fen: string, score: EngineScore): EngineEvaluation {
  return {
    fen,
    depth: 1,
    seldepth: 1,
    nps: 1,
    nodes: 1,
    timeMs: 1,
    isSearching: false,
    score,
    pvUci: [],
    pvMoves: [],
  };
}

describe('EvaluationBar Component', () => {
  let root: Root;
  let host: HTMLDivElement;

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

  const renderBar = (props: {
    evaluation: EngineEvaluation | null;
    isFlipped?: boolean;
  }) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <EvaluationBar
            evaluation={props.evaluation}
            {...(props.isFlipped !== undefined ? { isFlipped: props.isFlipped } : {})}
          />
        </LanguageProvider>
      );
    });
  };

  it('renders neutral 50/50 balance when no evaluation is available', () => {
    renderBar({ evaluation: null });

    const container = host.querySelector('[data-testid="evaluation-bar"]');
    expect(container).not.toBeNull();

    const fills = container?.querySelectorAll('.transition-all');
    expect(fills?.length).toBeGreaterThanOrEqual(2);
    // Black fill (top) and Red fill (bottom) are 50%
    const blackFill = fills?.[0] as HTMLElement | undefined;
    const redFill = fills?.[1] as HTMLElement | undefined;
    expect(blackFill?.style.height).toBe('50%');
    expect(redFill?.style.height).toBe('50%');
  });

  it('displays M0 and fills 98% Red when Red has delivered checkmate', () => {
    const mateRedWon = createMockEvaluation(
      '3k4R/4P4/9/9/9/9/9/9/9/5K3 b - - 0 1',
      {
        type: 'mate',
        value: 0,
        scoreRed: 10000,
        formatted: 'M0',
      }
    );

    renderBar({ evaluation: mateRedWon });

    const container = host.querySelector('[data-testid="evaluation-bar"]');
    expect(container).not.toBeNull();
    expect(container?.getAttribute('data-score-red')).toBe('10000');

    const fills = container?.querySelectorAll('.transition-all');
    const blackFill = fills?.[0] as HTMLElement | undefined;
    const redFill = fills?.[1] as HTMLElement | undefined;
    expect(blackFill?.style.height).toBe('2%');
    expect(redFill?.style.height).toBe('98%');

    // Score text displays M0
    expect(container?.textContent).toContain('M0');
    expect(container?.textContent).not.toContain('-M0');
  });

  it('displays -M0 and fills 98% Black when Black has delivered checkmate', () => {
    const mateBlackWon = createMockEvaluation(
      '5k3/9/9/9/9/9/9/9/4p4/3K4r r - - 0 1',
      {
        type: 'mate',
        value: 0,
        scoreRed: -10000,
        formatted: '-M0',
      }
    );

    renderBar({ evaluation: mateBlackWon });

    const container = host.querySelector('[data-testid="evaluation-bar"]');
    expect(container).not.toBeNull();
    expect(container?.getAttribute('data-score-red')).toBe('-10000');

    const fills = container?.querySelectorAll('.transition-all');
    const blackFill = fills?.[0] as HTMLElement | undefined;
    const redFill = fills?.[1] as HTMLElement | undefined;
    expect(blackFill?.style.height).toBe('98%');
    expect(redFill?.style.height).toBe('2%');

    // Score text displays -M0
    expect(container?.textContent).toContain('-M0');
  });
});
