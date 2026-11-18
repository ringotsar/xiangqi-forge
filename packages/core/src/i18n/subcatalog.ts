/**
 * Bundler-portable lazy loader for domain-specific 8-language translation sub-catalogs.
 *
 * @remarks
 * Requires callers to pass explicit per-language static ES `import()` thunks
 * (`LanguageSubcatalogLoaders<TCatalog>`) so both Vite (web) and Metro (React Native)
 * resolve chunks statically without `import.meta.glob`, `require.context`, or
 * computed module paths. Compile-time typing enforces completeness across all 8
 * {@link SupportedLanguage} entries.
 *
 * @packageDocumentation
 */
import type { SupportedLanguage } from './types';

/**
 * Complete map of static asynchronous loaders for one domain translation sub-catalog.
 *
 * @remarks
 * Every {@link SupportedLanguage} must provide its own static `() => import('./...')`
 * thunk; TypeScript rejects partial maps at compile time.
 */
export type LanguageSubcatalogLoaders<TCatalog> = Readonly<
  Record<SupportedLanguage, () => Promise<TCatalog>>
>;

/**
 * Memoized, retry-safe handle for loading a domain translation sub-catalog on demand.
 */
export interface LazySubcatalog<TCatalog> {
  /** Loads (or returns the cached) sub-catalog for `language`, deduplicating concurrent calls. */
  load(language: SupportedLanguage): Promise<TCatalog>;
  /** Synchronously returns the resolved sub-catalog for `language`, or `undefined` if not yet loaded. */
  getCached(language: SupportedLanguage): TCatalog | undefined;
  /** Returns `true` when the sub-catalog for `language` has already resolved into cache. */
  isLoaded(language: SupportedLanguage): boolean;
  /** Clears cached and in-flight entries (primarily for tests or memory-pressure handlers). */
  clearCache(): void;
}

/**
 * Creates a bundler-portable lazy sub-catalog backed by explicit per-language loaders.
 *
 * @param loaders Exhaustive map of `SupportedLanguage` to static async loader functions.
 * @returns A {@link LazySubcatalog} that caches resolved dictionaries and clears rejected
 * in-flight promises so transient load failures can be retried cleanly.
 * @throws Rejects from {@link LazySubcatalog.load} when the underlying loader rejects.
 *
 * @example
 * ```ts
 * const glossary = createLazySubcatalog({
 *   fr: async () => ({ check: 'Échec' }),
 *   en: async () => ({ check: 'Check' }),
 *   de: async () => ({ check: 'Schach' }),
 *   es: async () => ({ check: 'Jaque' }),
 *   ru: async () => ({ check: 'Шах' }),
 *   'zh-CN': async () => ({ check: '将军' }),
 *   'zh-TW': async () => ({ check: '將軍' }),
 *   vi: async () => ({ check: 'Chiếu' }),
 * });
 * const frCatalog = await glossary.load('fr');
 * frCatalog.check; // 'Échec'
 * ```
 */
export function createLazySubcatalog<TCatalog>(
  loaders: LanguageSubcatalogLoaders<TCatalog>,
): LazySubcatalog<TCatalog> {
  const resolved = new Map<SupportedLanguage, TCatalog>();
  const inFlight = new Map<SupportedLanguage, Promise<TCatalog>>();
  let cacheGeneration = 0;

  return {
    load(language: SupportedLanguage): Promise<TCatalog> {
      if (resolved.has(language)) {
        return Promise.resolve(resolved.get(language) as TCatalog);
      }

      const pending = inFlight.get(language);
      if (pending) {
        return pending;
      }

      const requestGeneration = cacheGeneration;
      let settled = false;
      const runLoader = async (): Promise<TCatalog> => {
        try {
          const catalog = await loaders[language]();
          if (cacheGeneration === requestGeneration) {
            resolved.set(language, catalog);
          }
          return catalog;
        } finally {
          settled = true;
          if (cacheGeneration === requestGeneration) {
            inFlight.delete(language);
          }
        }
      };

      const tracked = runLoader();
      if (!settled) {
        inFlight.set(language, tracked);
      }
      return tracked;
    },

    getCached(language: SupportedLanguage): TCatalog | undefined {
      return resolved.get(language);
    },

    isLoaded(language: SupportedLanguage): boolean {
      return resolved.has(language);
    },

    clearCache(): void {
      cacheGeneration += 1;
      resolved.clear();
      inFlight.clear();
    },
  };
}
