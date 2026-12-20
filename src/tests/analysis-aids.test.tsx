// @vitest-environment happy-dom
/**
 * Tests which analysis aids each mode shows, and the switches of the laboratory.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  ANALYSIS_AIDS,
  LAB_AIDS_AT_START,
  LabAnalysisPanel,
  aidsShownInMode,
  withAidSwitched,
  type AnalysisAid,
  type AnalysisAidSwitches,
  type GameMode,
  type LabAnalysisPanelProps,
} from '../modules/game-mode';
import { LanguageProvider } from '../modules/i18n';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const ALL_ON: AnalysisAidSwitches = {
  evaluationBar: true,
  bestMoveArrow: true,
  evaluationGraph: true,
  engineBanner: true,
};
const ALL_OFF: AnalysisAidSwitches = {
  evaluationBar: false,
  bestMoveArrow: false,
  evaluationGraph: false,
  engineBanner: false,
};

describe('aidsShownInMode', () => {
  it('names the four aids, in the order they are offered', () => {
    expect(ANALYSIS_AIDS).toEqual([
      'evaluationBar',
      'bestMoveArrow',
      'evaluationGraph',
      'engineBanner',
    ]);
  });

  it('shows no aid in a game played by a human, whatever the switches of the laboratory', () => {
    for (const mode of ['humanVsBot', 'humanVsHumanLocal'] as const) {
      expect(aidsShownInMode(mode, ALL_ON)).toEqual(ALL_OFF);
    }
  });

  it('shows the four aids in analysis mode, whatever the switches of the laboratory', () => {
    expect(aidsShownInMode('analysis', ALL_OFF)).toEqual(ALL_ON);
  });

  it('shows the bar, the arrow and the graph in a bot-vs-bot game, not the banner', () => {
    expect(aidsShownInMode('botVsBot', ALL_OFF)).toEqual({ ...ALL_ON, engineBanner: false });
    expect(aidsShownInMode('botVsBot', ALL_ON)).toEqual({ ...ALL_ON, engineBanner: false });
  });

  it.each(ANALYSIS_AIDS)(
    'shows the %s in the laboratory when its switch is on, and only then',
    (aid) => {
      const onlyThisOne = withAidSwitched(ALL_OFF, aid, true);
      expect(aidsShownInMode('lab', onlyThisOne)).toEqual(onlyThisOne);
      expect(aidsShownInMode('lab', onlyThisOne)[aid]).toBe(true);

      const allButThisOne = withAidSwitched(ALL_ON, aid, false);
      expect(aidsShownInMode('lab', allButThisOne)).toEqual(allButThisOne);
      expect(aidsShownInMode('lab', allButThisOne)[aid]).toBe(false);
    },
  );

  it('starts the laboratory with every aid off, like any game against the bot', () => {
    expect(LAB_AIDS_AT_START).toEqual(ALL_OFF);
    expect(aidsShownInMode('lab', LAB_AIDS_AT_START)).toEqual(
      aidsShownInMode('humanVsBot', LAB_AIDS_AT_START),
    );
  });

  it('answers for every mode', () => {
    const modes: GameMode[] = ['analysis', 'humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab'];
    for (const mode of modes) {
      expect(Object.keys(aidsShownInMode(mode, ALL_ON)).sort()).toEqual([...ANALYSIS_AIDS].sort());
    }
  });
});

describe('withAidSwitched', () => {
  it('changes one switch and leaves the given switches untouched', () => {
    const next = withAidSwitched(ALL_OFF, 'evaluationGraph', true);
    expect(next).toEqual({ ...ALL_OFF, evaluationGraph: true });
    expect(ALL_OFF.evaluationGraph).toBe(false);
    expect(withAidSwitched(next, 'evaluationGraph', false)).toEqual(ALL_OFF);
  });
});

describe('LabAnalysisPanel', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const show = (props: Partial<LabAnalysisPanelProps> = {}) => {
    const all: LabAnalysisPanelProps = {
      engineMode: 'fairy-stockfish-hce',
      onOpenAnalysisSettings: vi.fn(),
      aids: ALL_OFF,
      onAidChange: vi.fn(),
      ...props,
    };
    act(() =>
      root.render(
        <LanguageProvider>
          <LabAnalysisPanel {...all} />
        </LanguageProvider>,
      ),
    );
    return all;
  };
  const labAids = ANALYSIS_AIDS.filter((aid) => aid !== 'engineBanner');
  const switchOf = (aid: AnalysisAid) =>
    host.querySelector<HTMLButtonElement>(`[data-testid="lab-aid-${aid}"]`)!;

  it('offers one switch per aid, each named and explained', () => {
    show();
    const switches = [...host.querySelectorAll('[role="switch"]')];
    expect(switches.map((s) => s.getAttribute('data-testid'))).toEqual(
      labAids.map((aid) => `lab-aid-${aid}`),
    );
    for (const s of switches) {
      const label = host.querySelector(`#${s.getAttribute('aria-labelledby')}`);
      const hint = host.querySelector(`#${s.getAttribute('aria-describedby')}`);
      expect(label?.textContent?.trim()).not.toBe('');
      expect(hint?.textContent?.trim()).not.toBe('');
      // A missing translation would show its key
      expect(label?.textContent).not.toContain('ui.lab');
      expect(hint?.textContent).not.toContain('ui.lab');
    }
    expect(host.textContent).toContain('Barre d’évaluation');
    expect(host.textContent).toContain('Flèche du meilleur coup');
    expect(host.textContent).toContain('Graphique d’évaluation');
    expect(host.textContent).not.toContain('Bandeau du moteur');
  });

  it('shows the position of each switch', () => {
    show({ aids: { ...ALL_OFF, bestMoveArrow: true } });
    expect(labAids.map((aid) => switchOf(aid).getAttribute('aria-checked'))).toEqual([
      'false',
      'true',
      'false',
    ]);
  });

  it.each(labAids)('asks to turn the %s on when it is off, and off when it is on', (aid) => {
    const off = show();
    act(() => switchOf(aid).click());
    expect(off.onAidChange).toHaveBeenCalledTimes(1);
    expect(off.onAidChange).toHaveBeenCalledWith(aid, true);

    const on = show({ aids: ALL_ON });
    act(() => switchOf(aid).click());
    expect(on.onAidChange).toHaveBeenCalledTimes(1);
    expect(on.onAidChange).toHaveBeenCalledWith(aid, false);
  });

  it('names the analysis engine in use and opens its settings', () => {
    const props = show({ engineMode: 'fairy-stockfish-nnue' });
    expect(host.querySelector('[data-testid="lab-analysis-engine"]')?.textContent).toBe(
      'fairy-stockfish NNUE',
    );

    act(() =>
      host.querySelector<HTMLButtonElement>('[data-testid="lab-analysis-settings-btn"]')!.click(),
    );
    expect(props.onOpenAnalysisSettings).toHaveBeenCalledTimes(1);
    expect(props.onAidChange).not.toHaveBeenCalled();

    show({ engineMode: 'chessdb' });
    expect(host.querySelector('[data-testid="lab-analysis-engine"]')?.textContent).toBe(
      'ChessDB Cloud',
    );
  });
});
