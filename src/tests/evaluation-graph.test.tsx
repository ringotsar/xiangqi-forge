// @vitest-environment happy-dom
/**
 * Tests the EvaluationGraph SVG rendering, evaluation history paths, and current ply indicators.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { EvaluationGraph } from '../modules/board-ui/EvaluationGraph';
import { BLACK_PLAYER_COLOR, RED_PLAYER_COLOR } from '../modules/ui-primitives';
import { EVALUATION_GRAPH_GRADIENT } from '../modules/board-ui/constants';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('EvaluationGraph Component', () => {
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

  const renderGraph = (props: {
    evaluations: (number | null)[];
    currentPly: number;
    totalPlies: number;
    onSelectPly?: (ply: number) => void;
  }) => {
    act(() => {
      root.render(
        <LanguageProvider>
          <EvaluationGraph
            evaluations={props.evaluations}
            currentPly={props.currentPly}
            totalPlies={props.totalPlies}
            onSelectPly={props.onSelectPly ?? vi.fn()}
          />
        </LanguageProvider>,
      );
    });
  };

  it('renders with data-testid and preserves data-evaluations attribute', () => {
    const evals = [0.2, -0.4, null];
    renderGraph({ evaluations: evals, currentPly: 2, totalPlies: 2 });

    const container = host.querySelector('[data-testid="evaluation-graph"]');
    expect(container).not.toBeNull();
    expect(container?.getAttribute('data-evaluations')).toBe(JSON.stringify(evals));
  });

  it('does not plot a 0 cp point or circle when the latest ply has no evaluation yet', () => {
    // Ply 0 has +1.5, ply 1 has null (just played, being evaluated)
    renderGraph({
      evaluations: [1.5, null],
      currentPly: 1,
      totalPlies: 1,
    });

    const svg = host.querySelector('svg');
    expect(svg).not.toBeNull();

    // No line path should connect to (x1, midY=35) with 0 cp
    const linePaths = svg?.querySelectorAll('path.stroke-slate-700, path.dark\\:stroke-slate-200');
    // Segment of length 1 (ply 0 only) has no line path
    expect(linePaths?.length ?? 0).toBe(0);

    // Indicator circle for currentPly=1 should NOT be rendered at midY=35 (0 cp)
    const circles = svg?.querySelectorAll('circle');
    const indicatorCircle = Array.from(circles ?? []).find((c) => c.getAttribute('r') === '3.5');
    expect(indicatorCircle).toBeUndefined();

    // The dashed vertical indicator line is still drawn at the current ply
    const dashedLines = svg?.querySelectorAll('line[stroke-dasharray="2 2"]');
    expect(dashedLines?.length).toBe(1);
  });

  it('renders the indicator circle and path once the engine evaluation arrives', () => {
    // 1. Move played, unevaluated
    renderGraph({
      evaluations: [1.5, null],
      currentPly: 1,
      totalPlies: 1,
    });

    let indicatorCircle = Array.from(host.querySelectorAll('circle')).find(
      (c) => c.getAttribute('r') === '3.5',
    );
    expect(indicatorCircle).toBeUndefined();

    // 2. Evaluation arrives (+1.2)
    renderGraph({
      evaluations: [1.5, 1.2],
      currentPly: 1,
      totalPlies: 1,
    });

    indicatorCircle = Array.from(host.querySelectorAll('circle')).find(
      (c) => c.getAttribute('r') === '3.5',
    );
    expect(indicatorCircle).toBeDefined();

    // Score +1.2 should be placed above the zero line (midY = 35)
    const cy = Number(indicatorCircle?.getAttribute('cy'));
    expect(cy).toBeLessThan(35);

    // A line path should now exist between ply 0 and ply 1
    const linePaths = host.querySelectorAll('path.stroke-slate-700, path.dark\\:stroke-slate-200');
    expect(linePaths.length).toBe(1);
    const d = linePaths[0]?.getAttribute('d');
    expect(d).toContain('M 12');
    expect(d).toContain('L 348');
  });

  it('renders a valid 0.00 cp evaluation at the midY zero axis', () => {
    // Ply 0 has 0.0 (legitimate draw / equal score evaluated by engine)
    renderGraph({
      evaluations: [0.0],
      currentPly: 0,
      totalPlies: 0,
    });

    // When totalPlies is 0, no move history is drawn
    expect(host.querySelectorAll('path[fill="url(#evalAreaGradient)"]').length).toBe(0);

    // Now with totalPlies: 1 and ply 1 evaluated as 0.0
    renderGraph({
      evaluations: [0.5, 0.0],
      currentPly: 1,
      totalPlies: 1,
    });

    const indicatorCircle = Array.from(host.querySelectorAll('circle')).find(
      (c) => c.getAttribute('r') === '3.5',
    );
    expect(indicatorCircle).toBeDefined();
    expect(Number(indicatorCircle?.getAttribute('cy'))).toBe(35); // Exactly at midY
  });

  it('renders separate segments when there are gaps in evaluated plies', () => {
    // Plies 0, 1 evaluated, ply 2 null, plies 3, 4 evaluated
    renderGraph({
      evaluations: [1.0, 1.2, null, -1.0, -1.2],
      currentPly: 4,
      totalPlies: 4,
    });

    // Two line paths for the two disjoint evaluated segments
    const linePaths = host.querySelectorAll('path.stroke-slate-700, path.dark\\:stroke-slate-200');
    expect(linePaths.length).toBe(2);

    // Two area fills
    const areaPaths = host.querySelectorAll('path[fill="url(#evalAreaGradient)"]');
    expect(areaPaths.length).toBe(2);
  });

  it('handles click navigation to the corresponding ply', () => {
    const onSelectPly = vi.fn();
    renderGraph({
      evaluations: [0.5, -0.5, 0.2, -0.2],
      currentPly: 0,
      totalPlies: 3,
      onSelectPly,
    });

    const svg = host.querySelector('svg');
    expect(svg).not.toBeNull();

    // Mock getBoundingClientRect
    if (svg) {
      vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
        left: 0,
        top: 0,
        width: 360,
        height: 70,
        bottom: 70,
        right: 360,
        x: 0,
        y: 0,
        toJSON: () => {},
      });

      // Click around the middle (ratio ~ 0.5 -> ply 2 of 3)
      act(() => {
        svg.dispatchEvent(
          new MouseEvent('click', {
            clientX: 180,
            clientY: 35,
            bubbles: true,
          }),
        );
      });

      expect(onSelectPly).toHaveBeenCalledWith(2);
    }
  });

  it('accurately navigates to plies regardless of rendered container width', () => {
    const onSelectPly = vi.fn();
    renderGraph({
      evaluations: [0.5, -0.5, 0.2, -0.2, 0.1],
      currentPly: 0,
      totalPlies: 4,
      onSelectPly,
    });

    const svg = host.querySelector('svg');
    expect(svg).not.toBeNull();
    if (!svg) return;

    // Simulate rendered width of 500px with non-zero left offset
    vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 50,
      width: 500,
      height: 64,
      bottom: 114,
      right: 600,
      x: 100,
      y: 50,
      toJSON: () => {},
    });

    // Clicking at start of graph (svgX = 12) -> clientX = 100 + (12 / 360) * 500
    act(() => {
      svg.dispatchEvent(
        new MouseEvent('click', {
          clientX: 100 + (12 / 360) * 500,
          clientY: 80,
          bubbles: true,
        }),
      );
    });
    expect(onSelectPly).toHaveBeenLastCalledWith(0);

    // Clicking at end of graph (svgX = 348) -> clientX = 100 + (348 / 360) * 500
    act(() => {
      svg.dispatchEvent(
        new MouseEvent('click', {
          clientX: 100 + (348 / 360) * 500,
          clientY: 80,
          bubbles: true,
        }),
      );
    });
    expect(onSelectPly).toHaveBeenLastCalledWith(4);

    // Clicking at exact midpoint (ply 2 of 4) -> clientX = 100 + (180 / 360) * 500 = 350
    act(() => {
      svg.dispatchEvent(
        new MouseEvent('click', {
          clientX: 350,
          clientY: 80,
          bubbles: true,
        }),
      );
    });
    expect(onSelectPly).toHaveBeenLastCalledWith(2);
  });

  it('does not apply preserveAspectRatio="none" to prevent circle and stroke distortion', () => {
    renderGraph({
      evaluations: [0.5, -0.5],
      currentPly: 1,
      totalPlies: 1,
    });

    const svg = host.querySelector('svg');
    expect(svg).not.toBeNull();
    // preserveAspectRatio must not be "none" to preserve circle geometry and stroke ratios
    expect(svg?.getAttribute('preserveAspectRatio')).not.toBe('none');

    // The dashed indicator line uses vector-effect="non-scaling-stroke"
    const dashedLine = svg?.querySelector('line[stroke-dasharray="2 2"]');
    expect(dashedLine?.getAttribute('vector-effect')).toBe('non-scaling-stroke');
  });

  it('clamps mate scores to the graph extremities without distortion', () => {
    // Score +10000 (mate delivered by Red) placed at top edge of graph (paddingY = 8)
    renderGraph({
      evaluations: [0.0, 10000],
      currentPly: 1,
      totalPlies: 1,
    });

    const indicatorCircle = Array.from(host.querySelectorAll('circle')).find(
      (c) => c.getAttribute('r') === '3.5',
    );
    expect(indicatorCircle).toBeDefined();
    expect(Number(indicatorCircle?.getAttribute('cy'))).toBe(8);
  });

  it('uses userSpaceOnUse for evalAreaGradient to avoid color bleeding across the zero axis', () => {
    renderGraph({
      evaluations: [1.0, 2.0],
      currentPly: 1,
      totalPlies: 1,
    });

    const gradient = host.querySelector('#evalAreaGradient');
    expect(gradient).not.toBeNull();
    expect(gradient?.getAttribute('gradientUnits')).toBe('userSpaceOnUse');
    expect(gradient?.getAttribute('y1')).toBe('0');
    expect(gradient?.getAttribute('y2')).toBe('70');

    // The gradient uses static constants for base and peak opacity in light mode
    const stops = gradient?.querySelectorAll('stop');
    expect(stops?.length).toBe(4);
    const midStops = Array.from(stops ?? []).filter((s) => s.getAttribute('offset') === '50%');
    expect(midStops.length).toBe(2);
    expect(midStops[0]?.getAttribute('stop-color')).toBe(
      RED_PLAYER_COLOR.rgba(EVALUATION_GRAPH_GRADIENT.light.minOpacity),
    );
    expect(midStops[1]?.getAttribute('stop-color')).toBe(
      BLACK_PLAYER_COLOR.rgba(EVALUATION_GRAPH_GRADIENT.light.minOpacity),
    );

    const firstStop = stops?.[0];
    expect(firstStop?.getAttribute('stop-color')).toBe(
      RED_PLAYER_COLOR.rgba(EVALUATION_GRAPH_GRADIENT.light.maxOpacity),
    );

    const lastStop = stops?.[3];
    expect(lastStop?.getAttribute('stop-color')).toBe(
      BLACK_PLAYER_COLOR.rgba(EVALUATION_GRAPH_GRADIENT.light.maxOpacity),
    );
  });

  it('adapts evaluation gradient and indicator colors when dark mode is active', () => {
    document.documentElement.classList.add('dark');
    try {
      renderGraph({
        evaluations: [1.0, 2.0],
        currentPly: 1,
        totalPlies: 1,
      });

      const gradient = host.querySelector('#evalAreaGradient');
      expect(gradient).not.toBeNull();

      const stops = gradient?.querySelectorAll('stop');
      expect(stops?.length).toBe(4);
      const midStops = Array.from(stops ?? []).filter((s) => s.getAttribute('offset') === '50%');
      expect(midStops.length).toBe(2);
      expect(midStops[0]?.getAttribute('stop-color')).toBe(
        RED_PLAYER_COLOR.darkRgba(EVALUATION_GRAPH_GRADIENT.dark.minOpacity),
      );
      expect(midStops[1]?.getAttribute('stop-color')).toBe(
        BLACK_PLAYER_COLOR.darkRgba(EVALUATION_GRAPH_GRADIENT.dark.minOpacity),
      );

      const firstStop = stops?.[0];
      expect(firstStop?.getAttribute('stop-color')).toBe(
        RED_PLAYER_COLOR.darkRgba(EVALUATION_GRAPH_GRADIENT.dark.maxOpacity),
      );

      const lastStop = stops?.[3];
      expect(lastStop?.getAttribute('stop-color')).toBe(
        BLACK_PLAYER_COLOR.darkRgba(EVALUATION_GRAPH_GRADIENT.dark.maxOpacity),
      );
    } finally {
      document.documentElement.classList.remove('dark');
    }
  });
});
