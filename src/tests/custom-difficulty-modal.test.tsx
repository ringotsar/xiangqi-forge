// @vitest-environment happy-dom
/**
 * Tests custom AI settings dialog interactions and locale-aware numeric input.
 *
 * @packageDocumentation
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomDifficultyModal } from '../modules/play-vs-ai/CustomDifficultyModal';
import { LanguageProvider, TRANSLATIONS, useI18n } from '../modules/i18n';
import type { AiCustomSettings } from '../modules/play-vs-ai/types';
import type { SupportedLanguage } from '../modules/i18n/types';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('CustomDifficultyModal Component', () => {
  let root: Root;
  let host: HTMLDivElement;

  const defaultSettings: AiCustomSettings = {
    skillLevel: 20,
    depth: 11,
    movetimeSeconds: 2.5,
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

  const renderModal = async (props: {
    isOpen?: boolean;
    onClose?: () => void;
    onSave?: (settings: AiCustomSettings) => void;
    currentSettings?: AiCustomSettings;
    language?: SupportedLanguage;
  } = {}) => {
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
        </LanguageProvider>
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
    expect(host.textContent).toContain(`0.5s (${TRANSLATIONS.en.ui.customDifficulty.instantBlitz})`);
    expect(host.textContent).toContain(`2.0s (${TRANSLATIONS.en.ui.customDifficulty.classical})`);

    // Draw acceptance threshold should be +1.20 pions (120 cp)
    const drawLabel = host.querySelector('label[for="draw-threshold"]');
    const drawSpan = drawLabel?.nextElementSibling;
    expect(drawSpan?.textContent).toBe(`+1.20 ${TRANSLATIONS.en.ui.customDifficulty.pawns} (120 cp)`);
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
      expect(drawSpan?.textContent).toBe(`+1,20 ${TRANSLATIONS[lang].ui.customDifficulty.pawns} (120 cp)`);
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
      expect(drawSpan?.textContent).toBe(`+1.20 ${TRANSLATIONS[lang].ui.customDifficulty.pawns} (120 cp)`);
    }
  });

  it('should save modified settings when clicking Appliquer', async () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    await renderModal({ isOpen: true, onSave, onClose });

    const applyButton = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Appliquer')
    );
    expect(applyButton).toBeDefined();

    await act(async () => {
      applyButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onSave).toHaveBeenCalledWith(defaultSettings);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
