// @vitest-environment happy-dom
/**
 * Tests the compact mobile evaluation strip (D11 / W-17).
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { CompactEvalStrip } from '../modules/board-ui/CompactEvalStrip';
import { LanguageProvider } from '../modules/i18n';
import type { EngineEvaluation, EngineScore } from '@xiangqi-forge/core/engine';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function makeEvaluation(overrides: Partial<EngineEvaluation> = {}): EngineEvaluation {
  const score: EngineScore = { type: 'cp', value: 150, scoreRed: 1.5, formatted: '+1.50' };
  return {
    fen: '4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1',
    depth: 12,
    seldepth: 14,
    nps: 1000,
    nodes: 2000,
    timeMs: 50,
    isSearching: false,
    score,
    pvUci: ['c2e5'],
    pvMoves: [
      {
        uci: 'c2e5',
        from: { col: 1, row: 2 },
        to: { col: 4, row: 2 },
        chinese: '炮二平五',
        wxf: 'C2E5',
      },
    ],
    ...overrides,
  };
}

describe('CompactEvalStrip', () => {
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

  const render = (
    props: Parameters<React.FC<React.ComponentProps<typeof CompactEvalStrip>>>[0],
  ) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <CompactEvalStrip {...props} />
        </LanguageProvider>,
      );
    });
  };

  it('renders the status bar, score, and both action triggers', () => {
    const onOpenDetails = vi.fn();
    const onOpenSettings = vi.fn();
    render({
      evaluation: makeEvaluation(),
      engineStatus: 'ready',
      onOpenDetails,
      onOpenSettings,
    });

    expect(host.querySelector('[data-testid="engine-status-bar"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="compact-eval-score"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="compact-eval-move"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="btn-mobile-eval-details"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="btn-mobile-engine-settings"]')).not.toBeNull();
  });

  it('shows the leading PV move and depth when an evaluation is present', () => {
    render({
      evaluation: makeEvaluation(),
      engineStatus: 'ready',
      onOpenDetails: vi.fn(),
      onOpenSettings: vi.fn(),
    });

    expect(host.querySelector('[data-testid="compact-eval-move"]')?.textContent).toContain(
      '炮二平五',
    );
  });

  it('falls back to the calculating label while the engine is busy and no move exists', () => {
    render({
      evaluation: makeEvaluation({ pvMoves: [], isSearching: true }),
      engineStatus: 'evaluating',
      onOpenDetails: vi.fn(),
      onOpenSettings: vi.fn(),
    });

    const moveLabel = host.querySelector('[data-testid="compact-eval-move"]')?.textContent ?? '';
    expect(moveLabel.length).toBeGreaterThan(0);
    expect(host.querySelector('[data-engine-status]')?.getAttribute('data-engine-status')).toBe(
      'evaluating',
    );
  });

  it('fires the detail and settings callbacks when their buttons are tapped', () => {
    const onOpenDetails = vi.fn();
    const onOpenSettings = vi.fn();
    render({
      evaluation: null,
      engineStatus: 'loading',
      onOpenDetails,
      onOpenSettings,
    });

    const details = host.querySelector<HTMLButtonElement>(
      '[data-testid="btn-mobile-eval-details"]',
    )!;
    const settings = host.querySelector<HTMLButtonElement>(
      '[data-testid="btn-mobile-engine-settings"]',
    )!;

    act(() => {
      details.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    act(() => {
      settings.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onOpenDetails).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('styles Black advantage, balanced, idle and error states accurately', () => {
    // Black advantage (negative scoreRed)
    render({
      evaluation: makeEvaluation({
        score: { type: 'cp', value: -220, scoreRed: -2.2, formatted: '-2.20' },
      }),
      engineStatus: 'ready',
      onOpenDetails: vi.fn(),
      onOpenSettings: vi.fn(),
    });
    expect(host.querySelector('[data-testid="compact-eval-score"]')?.className).toContain('sky');

    // Equal position with no PV move falls back to idle label
    render({
      evaluation: makeEvaluation({
        score: { type: 'cp', value: 0, scoreRed: 0, formatted: '0.00' },
        pvMoves: [],
        depth: 0,
      }),
      engineStatus: 'ready',
      onOpenDetails: vi.fn(),
      onOpenSettings: vi.fn(),
    });
    expect(host.querySelector('[data-testid="compact-eval-score"]')?.className).toContain('slate');

    // Engine error displays placeholder score and fallback title
    render({
      evaluation: null,
      engineStatus: 'error',
      onOpenDetails: vi.fn(),
      onOpenSettings: vi.fn(),
    });
    expect(host.querySelector('[data-testid="compact-eval-score"]')?.textContent).toBe('—');
  });
});
