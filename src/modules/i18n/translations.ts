import type { SupportedLanguage, LanguageInfo, TranslationDictionary } from './types';
import {
  fr,
  en,
  de,
  es,
  ru,
  zhCN,
  zhTW,
  vi,
} from './locales';

export { fr, en, de, es, ru, zhCN, zhTW, vi };

export const SUPPORTED_LANGUAGES_INFO: Record<SupportedLanguage, LanguageInfo> = {
  fr: {
    code: 'fr',
    label: 'Français',
    englishLabel: 'French',
    flagAlt: 'Drapeau français',
  },
  en: {
    code: 'en',
    label: 'English',
    englishLabel: 'English',
    flagAlt: 'English flag',
  },
  de: {
    code: 'de',
    label: 'Deutsch',
    englishLabel: 'German',
    flagAlt: 'Deutsche Flagge',
  },
  es: {
    code: 'es',
    label: 'Español',
    englishLabel: 'Spanish',
    flagAlt: 'Bandera de España',
  },
  ru: {
    code: 'ru',
    label: 'Русский',
    englishLabel: 'Russian',
    flagAlt: 'Российский флаг',
  },
  'zh-CN': {
    code: 'zh-CN',
    label: '简体中文',
    englishLabel: 'Chinese (Simplified)',
    flagAlt: 'Simplified Chinese flag',
  },
  'zh-TW': {
    code: 'zh-TW',
    label: '繁體中文',
    englishLabel: 'Chinese (Traditional)',
    flagAlt: 'Traditional Chinese flag',
  },
  vi: {
    code: 'vi',
    label: 'Tiếng Việt',
    englishLabel: 'Vietnamese',
    flagAlt: 'Cờ Việt Nam',
  },
};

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
