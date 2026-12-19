// @vitest-environment happy-dom
/**
 * Tests the on-demand language loading: what the interface shows while a dictionary is
 * on its way, which choice wins when two are made in quick succession, what a failed
 * download leaves behind, and the synchronous dictionary the crash screen reads.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { DEFAULT_DICTIONARY, DICTIONARY_LOADERS } from '@xiangqi-forge/core/i18n';
import { LanguageProvider, loadStoredLanguage, saveStoredLanguage, useI18n } from '../modules/i18n';
import {
  dictionaryFor,
  isDictionaryLoaded,
  loadDictionary,
  prefetchDictionary,
  resetDictionaryCache,
} from '../modules/i18n/dictionary-loader';
import { ErrorBoundary } from '../modules/board-ui/ErrorBoundary';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

type Loaders = Record<string, () => Promise<unknown>>;

/** Exposes the rendered language and the two actions the tests drive. */
const Probe: React.FC = () => {
  const { language, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="language">{language}</span>
      <span data-testid="label">{t('ui.common.close')}</span>
      <button type="button" data-testid="pick-de" onClick={() => setLanguage('de')}>
        de
      </button>
      <button type="button" data-testid="pick-es" onClick={() => setLanguage('es')}>
        es
      </button>
      <button type="button" data-testid="pick-fr" onClick={() => setLanguage('fr')}>
        fr
      </button>
    </div>
  );
};

/** Renders a component that throws, inside the application's crash screen. */
const Boom: React.FC = () => {
  throw new Error('boom');
};

describe('on-demand language loading', () => {
  let host: HTMLDivElement;
  let root: Root;

  const text = (id: string): string =>
    document.querySelector(`[data-testid="${id}"]`)?.textContent ?? '';
  const click = async (id: string): Promise<void> => {
    const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (!el) throw new Error(`bouton introuvable : ${id}`);
    await act(async () => {
      el.click();
    });
  };

  beforeEach(() => {
    localStorage.clear();
    resetDictionaryCache();
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    resetDictionaryCache();
  });

  it('draws the default dictionary when the language asked for has not arrived', () => {
    expect(isDictionaryLoaded('de')).toBe(false);

    expect(dictionaryFor('de')).toBe(DEFAULT_DICTIONARY);
  });

  it('keeps the current language until the chosen one has arrived, then swaps', async () => {
    await loadDictionary('fr');
    await act(async () => {
      root.render(
        <LanguageProvider>
          <Probe />
        </LanguageProvider>,
      );
    });

    // The suite's browser declares French, and its dictionary is in memory.
    expect(text('language')).toBe('fr');

    let release: ((value: unknown) => void) | undefined;
    const loaders = DICTIONARY_LOADERS as unknown as Loaders;
    vi.spyOn(loaders, 'de').mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );

    await click('pick-de');

    // Nothing has been swapped yet: the screen still shows French, and French is what
    // a reload would restore, because the choice cannot be honoured yet.
    expect(text('language')).toBe('fr');
    expect(loadStoredLanguage()).not.toBe('de');

    const german = (await import('@xiangqi-forge/core/i18n/dictionaries')).de;
    await act(async () => {
      release?.(german);
      await Promise.resolve();
    });

    expect(text('language')).toBe('de');
    expect(text('label')).toBe(german.ui.common.close);
    expect(loadStoredLanguage()).toBe('de');
  });

  it('lets the last choice win when two downloads finish out of order', async () => {
    await loadDictionary('fr');
    await act(async () => {
      root.render(
        <LanguageProvider>
          <Probe />
        </LanguageProvider>,
      );
    });

    const pending: Record<string, (value: unknown) => void> = {};
    const loaders = DICTIONARY_LOADERS as unknown as Loaders;
    for (const code of ['de', 'es'] as const) {
      vi.spyOn(loaders, code).mockImplementation(
        () =>
          new Promise((resolve) => {
            pending[code] = resolve;
          }),
      );
    }

    await click('pick-de');
    await click('pick-es');

    const dictionaries = await import('@xiangqi-forge/core/i18n/dictionaries');
    // The first request comes back last.
    await act(async () => {
      pending.es?.(dictionaries.es);
      await Promise.resolve();
    });
    await act(async () => {
      pending.de?.(dictionaries.de);
      await Promise.resolve();
    });

    expect(text('language')).toBe('es');
    expect(loadStoredLanguage()).toBe('es');
  });

  it('stays on the current language when the download fails', async () => {
    await loadDictionary('fr');
    await act(async () => {
      root.render(
        <LanguageProvider>
          <Probe />
        </LanguageProvider>,
      );
    });

    const loaders = DICTIONARY_LOADERS as unknown as Loaders;
    vi.spyOn(loaders, 'de').mockImplementation(() => Promise.reject(new Error('hors ligne')));

    await click('pick-de');

    expect(text('language')).toBe('fr');
    // The failed choice is not persisted: a reload must not try to honour it.
    expect(loadStoredLanguage()).not.toBe('de');
  });

  it('swaps without waiting when the dictionary was prefetched', async () => {
    await loadDictionary('fr');
    await act(async () => {
      root.render(
        <LanguageProvider>
          <Probe />
        </LanguageProvider>,
      );
    });

    const warm = prefetchDictionary('de');
    void warm;
    await vi.waitFor(() => {
      expect(isDictionaryLoaded('de')).toBe(true);
    });

    await click('pick-de');

    // No await between the click and the new strings: the cache answered.
    expect(text('language')).toBe('de');
  });

  it('renders the crash screen synchronously, in the default language until a dictionary has arrived', async () => {
    const dictionaries = await import('@xiangqi-forge/core/i18n/dictionaries');
    saveStoredLanguage('de');

    vi.spyOn(console, 'error').mockImplementation(() => {});
    act(() => {
      root.render(
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>,
      );
    });

    const germanNotLoaded = document.body.textContent;
    expect(germanNotLoaded).toContain(DEFAULT_DICTIONARY.ui.common.unexpectedError);
    expect(germanNotLoaded).not.toContain(dictionaries.de.ui.common.unexpectedError);

    // Once the dictionary is in memory, the same screen reads it without any await.
    await loadDictionary('de');
    act(() => root.render(<div />));
    act(() => {
      root.render(
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>,
      );
    });

    expect(document.body.textContent).toContain(dictionaries.de.ui.common.unexpectedError);
  });
});
