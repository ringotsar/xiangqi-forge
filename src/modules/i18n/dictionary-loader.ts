/**
 * Keeps the dictionaries that have arrived and fetches the others on demand.
 *
 * @remarks
 * This is the single place where the application decides *when* a translation is
 * downloaded. It builds on `createLazySubcatalog` (`@xiangqi-forge/core/i18n`), which
 * already memoizes, deduplicates concurrent requests and forgets a rejected promise so
 * a transient failure can be retried. Around it, this module answers the two questions
 * the rest of the application asks:
 *
 * - **what can I draw right now, without waiting?** {@link dictionaryFor} always answers,
 *   falling back to the default dictionary, so no screen ever renders a missing
 *   translation table;
 * - **can I make the next switch instantaneous?** {@link prefetchDictionary} starts the
 *   download when the visitor's intention is visible (hovering or arrowing over a
 *   language, opening the menu) instead of when they commit, which is what removes the
 *   wait without ever showing a half-translated screen.
 *
 * A dictionary that has arrived stays in memory for the life of the page: switching back
 * and forth costs nothing after the first visit of each language.
 *
 * @packageDocumentation
 */
import {
  DICTIONARY_LOADERS,
  DEFAULT_DICTIONARY,
  createLazySubcatalog,
  type SupportedLanguage,
  type TranslationDictionary,
} from '@xiangqi-forge/core/i18n';

const dictionaries = createLazySubcatalog<TranslationDictionary>(DICTIONARY_LOADERS);

/**
 * Dictionary to render for a language, synchronously.
 *
 * @param language Language the application wants to display.
 * @returns The loaded dictionary when it has arrived, the default dictionary otherwise.
 * Never `undefined`, never a promise: every call site is a render path.
 */
export function dictionaryFor(language: SupportedLanguage): TranslationDictionary {
  return dictionaries.getCached(language) ?? DEFAULT_DICTIONARY;
}

/**
 * Reports whether a language can be displayed without waiting.
 *
 * @param language Language to test.
 * @returns `true` when its dictionary is already in memory.
 */
export function isDictionaryLoaded(language: SupportedLanguage): boolean {
  return dictionaries.isLoaded(language);
}

/**
 * Downloads the dictionary of a language, now.
 *
 * @param language Language whose dictionary is wanted.
 * @returns The dictionary once it has arrived. The returned promise rejects when the
 * download fails; callers that only warm the cache can ignore it, callers that switch
 * language must handle it and stay on the current one.
 */
export function loadDictionary(language: SupportedLanguage): Promise<TranslationDictionary> {
  return dictionaries.load(language);
}

/**
 * Warms the cache for a language the visitor is reaching for, and never throws.
 *
 * @param language Language the visitor is about to choose.
 *
 * @remarks
 * Used on hover, on arrow-key focus and on menu opening: a failure here is silent and
 * costs nothing, because the real switch loads again and reports its own outcome.
 */
export function prefetchDictionary(language: SupportedLanguage): void {
  if (dictionaries.isLoaded(language)) return;
  void dictionaries.load(language).catch(() => {});
}

/**
 * Loads every dictionary, for the environments that need all of them at once.
 *
 * @returns A promise resolved once the eight dictionaries are in memory.
 *
 * @remarks
 * Called once by the test setup, so that a suite asserting on translated text does not
 * have to become asynchronous to reach the dictionary it needs. Never called by the
 * application: downloading eight dictionaries would undo the point of this module.
 */
export async function preloadAllDictionaries(): Promise<void> {
  await Promise.all(
    (Object.keys(DICTIONARY_LOADERS) as SupportedLanguage[]).map((language) =>
      dictionaries.load(language),
    ),
  );
}

/**
 * Forgets every loaded dictionary.
 *
 * @remarks
 * Only tests need it: they start each case from a known cache, then observe a real
 * download instead of a memoized one.
 */
export function resetDictionaryCache(): void {
  dictionaries.clearCache();
}
