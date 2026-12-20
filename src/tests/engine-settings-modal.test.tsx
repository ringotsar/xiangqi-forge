// @vitest-environment happy-dom
/**
 * Tests what the engine settings dialog shows on opening: the choice of the
 * engine, with every other setting folded under the advanced settings.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { EngineSettingsModal } from '../modules/board-ui/EngineSettingsModal';
import type { EngineSwitchState } from '../modules/engine/engine-service';
import { DEFAULT_ENGINE_SETTINGS, type EngineSettings } from '@xiangqi-forge/core/engine';
import { LanguageProvider } from '../modules/i18n';

// React requires this flag for client-rendered act() tests.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const ENGINE_CHOICES = [
  'engine-mode-fairy-stockfish-hce',
  'engine-mode-fairy-stockfish-nnue',
  'engine-mode-chessdb',
  'engine-mode-custom-api',
];
const ADVANCED_SETTINGS = [
  'engine-elo-estimation',
  'engine-setting-multipv',
  'engine-setting-depth',
  'engine-setting-search-time',
  'engine-setting-threads',
  'engine-setting-hash',
];

describe('EngineSettingsModal: the engine choice first, the rest folded', () => {
  let root: Root;
  let host: HTMLDivElement;
  let onSave: ReturnType<typeof vi.fn<(settings: EngineSettings) => void>>;

  const show = (isOpen = true, currentSettings: EngineSettings = DEFAULT_ENGINE_SETTINGS) =>
    act(() =>
      root.render(
        <LanguageProvider>
          <EngineSettingsModal
            isOpen={isOpen}
            onClose={vi.fn()}
            currentSettings={currentSettings}
            onSave={onSave}
            onReset={vi.fn()}
          />
        </LanguageProvider>,
      ),
    );
  const byId = (testId: string) => host.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  const advanced = () => byId('engine-advanced-settings') as HTMLDetailsElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    onSave = vi.fn<(settings: EngineSettings) => void>();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it('opens with the advanced settings folded', () => {
    show();
    expect(advanced().tagName).toBe('DETAILS');
    expect(advanced().open).toBe(false);
    expect(advanced().hasAttribute('open')).toBe(false);
  });

  it('keeps the four engines out of the folded part', () => {
    show();
    for (const choice of ENGINE_CHOICES) {
      expect(byId(choice), choice).not.toBeNull();
      expect(advanced().contains(byId(choice)), choice).toBe(false);
    }
    expect(byId('engine-choice')?.contains(byId('engine-mode-fairy-stockfish-nnue'))).toBe(true);
  });

  it('folds every other setting, and the strength estimate that follows them', () => {
    show();
    for (const setting of ADVANCED_SETTINGS) {
      expect(byId(setting), setting).not.toBeNull();
      expect(advanced().contains(byId(setting)), setting).toBe(true);
    }
    // No range, number or choice of a search setting is left outside the fold
    for (const field of host.querySelectorAll(
      'input[type="range"], input[type="number"], select',
    )) {
      expect(advanced().contains(field)).toBe(true);
    }
  });

  it('leaves the buttons of the dialog outside the fold', () => {
    show();
    for (const id of ['engine-settings-apply', 'engine-settings-cancel', 'engine-settings-reset']) {
      expect(byId(id), id).not.toBeNull();
      expect(advanced().contains(byId(id)), id).toBe(false);
    }
    // The engine GPL source section has moved to its dedicated LicenseModal
    expect(byId('engine-gpl-source-section')).toBeNull();
  });

  it('names the fold and tells what it holds', () => {
    show();
    const toggle = byId('engine-advanced-settings-toggle')!;
    expect(toggle.tagName).toBe('SUMMARY');
    expect(toggle.parentElement).toBe(advanced());
    expect(toggle.textContent).toContain('Réglages avancés');
    expect(toggle.textContent).toContain('profondeur');
  });

  it('is folded again each time the dialog is opened', () => {
    show();
    act(() => {
      advanced().open = true;
    });
    expect(advanced().open).toBe(true);

    show(false);
    expect(byId('engine-advanced-settings')).toBeNull();

    show();
    expect(advanced().open).toBe(false);
  });

  it('saves the engine picked without the advanced settings being opened, and leaves them as they were', () => {
    const current: EngineSettings = { ...DEFAULT_ENGINE_SETTINGS, multiPv: 3, depth: 14 };
    show(true, current);
    act(() => byId('engine-mode-fairy-stockfish-nnue')!.click());
    act(() => byId('engine-settings-apply')!.click());

    expect(advanced().open).toBe(false);
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]![0];
    expect(saved.engineMode).toBe('fairy-stockfish-nnue');
    expect(saved.multiPv).toBe(3);
    expect(saved.depth).toBe(14);
    expect(saved.searchTimeSeconds).toBe(current.searchTimeSeconds);
    expect(saved.hashSizeMb).toBe(current.hashSizeMb);
  });
});

describe('EngineSettingsModal: the waiting window of an engine switch', () => {
  let root: Root;
  let host: HTMLDivElement;

  const show = (state: EngineSwitchState | null) =>
    act(() =>
      root.render(
        <LanguageProvider>
          <EngineSettingsModal
            isOpen
            onClose={onClose}
            currentSettings={DEFAULT_ENGINE_SETTINGS}
            onSave={vi.fn()}
            onReset={vi.fn()}
            engineSwitch={state}
            onCancelSwitch={onCancelSwitch}
          />
        </LanguageProvider>,
      ),
    );

  const onClose = vi.fn();
  const onCancelSwitch = vi.fn();
  const byId = (testId: string) => host.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  const close = () => byId('engine-switch-close') as HTMLButtonElement | null;
  const step = () => document.querySelector('[data-testid="engine-switch-step"]')?.textContent;

  beforeEach(() => {
    vi.useFakeTimers();
    onClose.mockClear();
    onCancelSwitch.mockClear();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
  });

  it('announces the step of the load instead of the settings form', () => {
    show({ id: 1, phase: 'negotiating', settled: false, failed: false });

    expect(byId('engine-mode-fairy-stockfish-hce')).toBeNull();
    expect(step()).toBe('Négociation du protocole…');
  });

  it('says which step is under way, one of the three observable ones', () => {
    show({ id: 1, phase: 'preparing', settled: false, failed: false });
    expect(step()).toBe('Préparation du moteur…');

    show({ id: 2, phase: 'applying', settled: false, failed: false });
    expect(step()).toBe('Application des réglages…');
  });

  it('keeps its close button disabled during the first three seconds', () => {
    show({ id: 1, phase: 'preparing', settled: false, failed: false });
    expect(close()?.disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(2900);
    });
    expect(close()?.disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(close()?.disabled).toBe(false);
  });

  it('counts down the seconds left before it can be closed', () => {
    show({ id: 1, phase: 'preparing', settled: false, failed: false });
    expect(close()?.textContent).toBe('Fermer dans 3 s');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(close()?.textContent).toBe('Fermer dans 2 s');

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(close()?.textContent).toBe('Fermer et garder le moteur actuel');
  });

  it('abandons the switch when it is closed, and closes the dialog', () => {
    show({ id: 1, phase: 'preparing', settled: false, failed: false });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    act(() => close()!.click());

    expect(onCancelSwitch).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('announces a failed load and the engine that kept the hand', () => {
    show({ id: 1, phase: null, settled: true, failed: true });

    expect(step()).toContain('Le nouveau moteur n');
    expect(step()).toContain('reste actif');
  });
});
