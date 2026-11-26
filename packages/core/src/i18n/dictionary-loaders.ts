/**
 * Declares the one dictionary that ships with the application and the loaders that fetch
 * the other seven.
 *
 * @remarks
 * This module is part of the `@xiangqi-forge/core/i18n` barrel because the landing screen
 * needs both halves: the default dictionary to draw something before anything else is
 * downloaded, and the loaders to fetch the language a visitor asks for. Only
 * `./locales/en` is a static import here — the seven other dictionaries are `import()`
 * thunks, so a bundler turns them into chunks nobody downloads unless they ask.
 *
 * The thunks are written one by one rather than computed: a path built from the language
 * code would defeat Vite and Metro alike.
 *
 * @packageDocumentation
 */
import type { SupportedLanguage, TranslationDictionary } from './types';
import { en } from './locales/en';

/**
 * The dictionary that is always available, synchronously, in every environment.
 *
 * @remarks
 * Two code paths may not wait for anything: the crash screen, which renders outside
 * React's providers when the application is already broken, and the first paint of a
 * visitor who reads the default language. Both read this one.
 */
export const DEFAULT_DICTIONARY: TranslationDictionary = en;

/**
 * One static loader per supported language, complete by construction.
 *
 * @remarks
 * The mapped type is `Record<SupportedLanguage, …>`: forget a language and the file
 * stops compiling, which is the same guarantee the dictionary interface gives for
 * missing keys. The default language has a loader too, so callers never need a special
 * case — it simply resolves from the dictionary already in memory.
 */
export const DICTIONARY_LOADERS: Readonly<
  Record<SupportedLanguage, () => Promise<TranslationDictionary>>
> = {
  fr: () => import('./locales/fr').then((module) => module.fr),
  en: () => Promise.resolve(en),
  de: () => import('./locales/de').then((module) => module.de),
  es: () => import('./locales/es').then((module) => module.es),
  ru: () => import('./locales/ru').then((module) => module.ru),
  'zh-CN': () => import('./locales/zh-CN').then((module) => module.zhCN),
  'zh-TW': () => import('./locales/zh-TW').then((module) => module.zhTW),
  vi: () => import('./locales/vi').then((module) => module.vi),
};
