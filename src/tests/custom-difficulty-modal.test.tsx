// @vitest-environment happy-dom
/**
 * Tests custom bot settings dialog interactions and locale-aware numeric input.
 *
 * @packageDocumentation
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'bun:test';
import { CustomDifficultyModal } from '../modules/solo-game/CustomDifficultyModal';
import { preloadAllDictionaries } from '../modules/i18n/dictionary-loader';
import { BOT_NODE_LIMIT_STEPS, DEFAULT_BOT_CUSTOM_SETTINGS } from '@xiangqi-forge/core/solo-game';
import { MAX_CANDIDATE_LINES } from '@xiangqi-forge/core/engine';
import { LanguageProvider, useI18n } from '../modules/i18n';
import type { BotCustomSettings } from '@xiangqi-forge/core/solo-game';
import type { SupportedLanguage } from '@xiangqi-forge/core/i18n';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/**
 * This suite renders the modal in all eight languages (`it.each(Object.keys(TRANSLATIONS))`)
 * and asserts the translated strings, so every dictionary must be in the loader's cache
 * when the assertions run. The dom project's setup preloads only the French baseline —
 * English falls back to the statically bundled default, but de/es/ru/vi/zh would render
 * English and fail. A suite that switches languages beyond fr/en manages its own cache;
 * `test-project-assignment.test.ts` names this rule when a file breaks it.
 */
beforeAll(() => preloadAllDictionaries());

describe('CustomDifficultyModal Component', () => {
  let root: Root;
  let host: HTMLDivElement;

  const defaultSettings: BotCustomSettings = {
    nodes: 0,
    multiPv: 4,
    skillLevel: 20,
    depth: 11,
    movetimeSeconds: 2.5,
    minMoveDelaySeconds: 0,
    threads: 2,
    hashSizeMb: 64,
    model: 'stockfish-nnue-full',
    drawAcceptanceThresholdCp: 120,
  };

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

  const LanguageSwitcher: React.FC<{ targetLang: SupportedLanguage }> = ({ targetLang }) => {
    const { setLanguage } = useI18n();
    React.useEffect(() => {
      setLanguage(targetLang);
    }, [targetLang, setLanguage]);
    return null;
  };

  const renderModal = async (
    props: {
      isOpen?: boolean;
      onClose?: () => void;
      onSave?: (settings: BotCustomSettings) => void;
      currentSettings?: BotCustomSettings;
      language?: SupportedLanguage;
    } = {},
  ) => {
    const {
      isOpen = true,
      onClose = vi.fn(),
      onSave = vi.fn(),
      currentSettings = defaultSettings,
      language = 'fr',
    } = props;

    await act(async () => {
      root.render(
        <LanguageProvider>
          <LanguageSwitcher targetLang={language} />
          <CustomDifficultyModal
            isOpen={isOpen}
            onClose={onClose}
            onSave={onSave}
            currentSettings={currentSettings}
          />
        </LanguageProvider>,
      );
    });

    return { onClose, onSave };
  };

  it('should not render anything when isOpen is false', async () => {
    await renderModal({ isOpen: false });
    expect(host.innerHTML).toBe('');
  });

  it('should close when clicking on the backdrop overlay', async () => {
    const onClose = vi.fn();
    await renderModal({ isOpen: true, onClose });

    const backdrop = host.querySelector('[data-testid="custom-difficulty-modal"]');
    expect(backdrop).not.toBeNull();

    await act(async () => {
      backdrop?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should not close when clicking inside the modal content box', async () => {
    const onClose = vi.fn();
    await renderModal({ isOpen: true, onClose });

    const title = host.querySelector('#custom-difficulty-title');
    expect(title).not.toBeNull();

    await act(async () => {
      title?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('should close when pressing the Escape key', async () => {
    const onClose = vi.fn();
    await renderModal({ isOpen: true, onClose });

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should format decimal numbers with comma in French (fr)', async () => {
    await renderModal({ isOpen: true, language: 'fr' });

    // Movetime header should be 2,5s (not 2.5s)
    const movetimeLabel = host.querySelector('label[for="movetime"]');
    const movetimeSpan = movetimeLabel?.nextElementSibling;
    expect(movetimeSpan?.textContent).toBe('2,5s');

    // Movetime tick labels
    expect(host.textContent).toContain('0,5s (Blitz instantané)');
    expect(host.textContent).toContain('2,0s (Classique)');

    // Draw acceptance threshold should be +1,20 pions (120 cp) (not +1.20)
    const drawLabel = host.querySelector('label[for="draw-threshold"]');
    const drawSpan = drawLabel?.nextElementSibling;
    expect(drawSpan?.textContent).toBe('+1,20 pions (120 cp)');
  });

  it('should format decimal numbers with dot in English (en)', async () => {
    await renderModal({ isOpen: true, language: 'en' });

    // Movetime header should be 2.5s
    const movetimeLabel = host.querySelector('label[for="movetime"]');
    const movetimeSpan = movetimeLabel?.nextElementSibling;
    expect(movetimeSpan?.textContent).toBe('2.5s');

    // Movetime tick labels
    expect(host.textContent).toContain(
      `0.5s (${TRANSLATIONS.en.ui.customDifficulty.instantBlitz})`,
    );
    expect(host.textContent).toContain(`2.0s (${TRANSLATIONS.en.ui.customDifficulty.classical})`);

    // Draw acceptance threshold should be +1.20 pions (120 cp)
    const drawLabel = host.querySelector('label[for="draw-threshold"]');
    const drawSpan = drawLabel?.nextElementSibling;
    expect(drawSpan?.textContent).toBe(
      `+1.20 ${TRANSLATIONS.en.ui.customDifficulty.pawns} (120 cp)`,
    );
  });

  it('should format decimal numbers with comma in other comma-based languages (de, es, ru, vi)', async () => {
    const commaLangs: SupportedLanguage[] = ['de', 'es', 'ru', 'vi'];
    for (const lang of commaLangs) {
      await renderModal({ isOpen: true, language: lang });
      const movetimeLabel = host.querySelector('label[for="movetime"]');
      const movetimeSpan = movetimeLabel?.nextElementSibling;
      expect(movetimeSpan?.textContent).toBe('2,5s');

      const drawLabel = host.querySelector('label[for="draw-threshold"]');
      const drawSpan = drawLabel?.nextElementSibling;
      expect(drawSpan?.textContent).toBe(
        `+1,20 ${TRANSLATIONS[lang].ui.customDifficulty.pawns} (120 cp)`,
      );
    }
  });

  it('should format decimal numbers with dot in Chinese (zh-CN, zh-TW)', async () => {
    const dotLangs: SupportedLanguage[] = ['zh-CN', 'zh-TW'];
    for (const lang of dotLangs) {
      await renderModal({ isOpen: true, language: lang });
      const movetimeLabel = host.querySelector('label[for="movetime"]');
      const movetimeSpan = movetimeLabel?.nextElementSibling;
      expect(movetimeSpan?.textContent).toBe('2.5s');

      const drawLabel = host.querySelector('label[for="draw-threshold"]');
      const drawSpan = drawLabel?.nextElementSibling;
      expect(drawSpan?.textContent).toBe(
        `+1.20 ${TRANSLATIONS[lang].ui.customDifficulty.pawns} (120 cp)`,
      );
    }
  });

  it('should save modified settings when clicking Appliquer', async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    await renderModal({ isOpen: true, onSave, onClose });

    const applyButton = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Appliquer'),
    );
    expect(applyButton).toBeDefined();

    await act(async () => {
      applyButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onSave).toHaveBeenCalledWith(defaultSettings);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  describe('search limits of the custom bot', () => {
    /** Moves a slider to `value`, as a player dragging it would. */
    const moveSlider = async (id: string, value: number) => {
      const input = host.querySelector<HTMLInputElement>(`#${id}`);
      if (!input) throw new Error(`no slider #${id}`);
      const setValue = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(input) as object,
        'value',
      )?.set;
      await act(async () => {
        setValue?.call(input, String(value));
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };

    const clickButton = async (label: string) => {
      const button = Array.from(host.querySelectorAll('button')).find((b) =>
        b.textContent?.includes(label),
      );
      if (!button) throw new Error(`no button "${label}"`);
      await act(async () => {
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    };

    const shown = (testId: string) => host.querySelector(`[data-testid="${testId}"]`)?.textContent;

    it('shows the node limit and the number of candidate moves of the current settings', async () => {
      await renderModal({ currentSettings: { ...defaultSettings, nodes: 20_000, multiPv: 3 } });

      // French groups thousands with a narrow no-break space.
      expect(shown('custom-node-limit-value')).toMatch(/^20\s000$/);
      expect(shown('custom-candidate-lines-value')).toBe('3');
      expect(host.querySelector<HTMLInputElement>('#node-limit')?.value).toBe(
        String(BOT_NODE_LIMIT_STEPS.indexOf(20_000)),
      );
      expect(host.querySelector<HTMLInputElement>('#candidate-lines')?.value).toBe('3');
    });

    it('shows a node limit of 0 as no limit, at the far end of the slider', async () => {
      await renderModal({ currentSettings: { ...defaultSettings, nodes: 0 } });

      expect(shown('custom-node-limit-value')).toBe(
        TRANSLATIONS.fr.ui.customDifficulty.nodesUnlimited,
      );
      expect(host.querySelector<HTMLInputElement>('#node-limit')?.value).toBe(
        String(BOT_NODE_LIMIT_STEPS.length - 1),
      );
    });

    it('places a node limit that is not one of the steps on the closest step', async () => {
      await renderModal({ currentSettings: { ...defaultSettings, nodes: 150_000 } });

      // 150 000 is as far from 100 000 as from 200 000: the lower step is kept.
      expect(host.querySelector<HTMLInputElement>('#node-limit')?.value).toBe(
        String(BOT_NODE_LIMIT_STEPS.indexOf(100_000)),
      );
      // The value itself is shown and saved unchanged until the slider is moved.
      expect(shown('custom-node-limit-value')).toMatch(/^150\s000$/);
    });

    it.each(BOT_NODE_LIMIT_STEPS.map((nodes, index) => [index, nodes] as const))(
      'saves step %d of the node slider as %d nodes',
      async (index, nodes) => {
        const onSave = vi.fn();
        // Starts from a value the slider has to change.
        const start = nodes === 5000 ? 10_000 : 5000;
        await renderModal({ onSave, currentSettings: { ...defaultSettings, nodes: start } });

        await moveSlider('node-limit', index);
        await clickButton('Appliquer');

        expect(onSave).toHaveBeenCalledWith({ ...defaultSettings, nodes });
      },
    );

    it('saves the number of candidate moves chosen on its slider', async () => {
      const onSave = vi.fn();
      await renderModal({ onSave });

      await moveSlider('candidate-lines', 1);
      expect(shown('custom-candidate-lines-value')).toBe('1');
      await clickButton('Appliquer');

      expect(onSave).toHaveBeenCalledWith({ ...defaultSettings, multiPv: 1 });
    });

    it('offers 1 to 8 candidate moves', async () => {
      await renderModal();

      const slider = host.querySelector<HTMLInputElement>('#candidate-lines');
      expect(slider?.min).toBe('1');
      expect(slider?.max).toBe(String(MAX_CANDIDATE_LINES));
      expect(MAX_CANDIDATE_LINES).toBe(8);
    });

    it('restores the default node limit and number of candidate moves on reset', async () => {
      const onSave = vi.fn();
      await renderModal({
        onSave,
        currentSettings: { ...defaultSettings, nodes: 1000, multiPv: 8 },
      });

      await clickButton(TRANSLATIONS.fr.ui.customDifficulty.reset);
      await clickButton('Appliquer');

      expect(onSave).toHaveBeenCalledWith(DEFAULT_BOT_CUSTOM_SETTINGS);
      expect(DEFAULT_BOT_CUSTOM_SETTINGS.nodes).toBe(50_000);
      expect(DEFAULT_BOT_CUSTOM_SETTINGS.multiPv).toBe(4);
    });

    it('shows the minimum delay of the current settings with the decimal separator of the language', async () => {
      await renderModal({
        currentSettings: { ...defaultSettings, minMoveDelaySeconds: 0.8 },
        language: 'fr',
      });
      expect(shown('custom-min-move-delay-value')).toBe('0,8s');
      expect(host.querySelector<HTMLInputElement>('#min-move-delay')?.value).toBe('0.8');
    });

    it('saves the minimum delay chosen on its slider, from 0 to 5 seconds', async () => {
      const onSave = vi.fn();
      await renderModal({ onSave });
      const slider = host.querySelector<HTMLInputElement>('#min-move-delay');
      expect(slider?.min).toBe('0');
      expect(slider?.max).toBe('5');

      await moveSlider('min-move-delay', 1.5);
      expect(shown('custom-min-move-delay-value')).toBe('1,5s');
      await clickButton('Appliquer');

      expect(onSave).toHaveBeenCalledWith({ ...defaultSettings, minMoveDelaySeconds: 1.5 });
    });

    it('restores the default minimum delay on reset', async () => {
      const onSave = vi.fn();
      await renderModal({
        onSave,
        currentSettings: { ...defaultSettings, minMoveDelaySeconds: 4 },
      });

      await clickButton(TRANSLATIONS.fr.ui.customDifficulty.reset);
      await clickButton('Appliquer');

      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ minMoveDelaySeconds: 0.8 }));
    });

    it.each(Object.keys(TRANSLATIONS) as SupportedLanguage[])(
      'explains the minimum delay in %s',
      async (language) => {
        await renderModal({ language });
        const strings = TRANSLATIONS[language].ui.customDifficulty;

        expect(host.querySelector('label[for="min-move-delay"]')?.textContent).toBe(
          strings.minMoveDelay,
        );
        expect(host.textContent).toContain(strings.minMoveDelayHint);
      },
    );

    it.each(Object.keys(TRANSLATIONS) as SupportedLanguage[])(
      'explains both settings in %s',
      async (language) => {
        await renderModal({ language });
        const strings = TRANSLATIONS[language].ui.customDifficulty;

        expect(host.querySelector('label[for="node-limit"]')?.textContent).toBe(strings.nodes);
        expect(host.querySelector('label[for="candidate-lines"]')?.textContent).toBe(
          strings.candidateLines,
        );
        expect(host.textContent).toContain(strings.nodesHint);
        expect(host.textContent).toContain(strings.candidateLinesHint);
      },
    );
  });
});
