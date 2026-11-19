// @vitest-environment happy-dom
/**
 * Tests what the engine settings dialog shows on opening: the choice of the
 * engine, with every other setting folded under the advanced settings.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EngineSettingsModal } from '../modules/board-ui/EngineSettingsModal';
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
