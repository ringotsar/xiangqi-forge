/**
 * Holds the eight translation dictionaries, the one that never leaves the bundle, and
 * the static per-language loaders the application uses to fetch the others.
 *
 * @remarks
 * This module is **not** part of the `@xiangqi-forge/core/i18n` barrel on purpose: the
 * barrel is imported by the landing screen, and exporting the aggregate from there
 * would pull eight dictionaries — about 69 kB compressed — into the first screen for
 * visitors who read one. Consumers that genuinely need all of them at once (tests,
 * parity checks, a host that has no code splitting) import this subpath explicitly:
 * `@xiangqi-forge/core/i18n/dictionaries`.
 *
 * The loaders are written one by one, as static `import()` thunks, so that both Vite
 * and Metro can see the target of each call: a computed path would defeat bundlers,
 * and `import.meta.glob` would tie the package to Vite.
 *
 * @packageDocumentation
 */
import type { SupportedLanguage, TranslationDictionary } from './types';
import { fr } from './locales/fr';
import { en } from './locales/en';
import { de } from './locales/de';
import { es } from './locales/es';
import { ru } from './locales/ru';
import { zhCN } from './locales/zh-CN';
import { zhTW } from './locales/zh-TW';
import { vi } from './locales/vi';

export { fr, en, de, es, ru, zhCN, zhTW, vi };

/** Complete UI translations indexed by supported language code. */
export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  fr,
  en,
  de,
  es,
  ru,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  vi,
};
