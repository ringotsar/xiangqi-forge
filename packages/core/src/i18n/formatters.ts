/**
 * Formats numbers and engine evaluations according to supported language locales.
 *
 * @remarks
 * Formatting is a pure presentation utility; language selection and dictionary
 * lookup are handled by the i18n context.
 *
 * @packageDocumentation
 */
import type { SupportedLanguage } from './types';
import type { EngineScore } from '../engine/types';

/**
 * Standard mapping between supported language codes and their corresponding BCP-47 locale tags.
 */
export const LANGUAGE_LOCALE_MAP: Record<SupportedLanguage, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  ru: 'ru-RU',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  vi: 'vi-VN',
} as const;

/**
 * Resolve BCP-47 locale string for any supported language.
 */
export function getLocaleForLanguage(lang: SupportedLanguage): string {
  return LANGUAGE_LOCALE_MAP[lang] ?? 'fr-FR';
}

/**
 * Returns the localized decimal separator character (e.g. ',' for French/German/Spanish/Russian/Vietnamese, '.' for English/Chinese).
 */
export function getDecimalSeparator(lang: SupportedLanguage): string {
  try {
    const locale = getLocaleForLanguage(lang);
    const parts = new Intl.NumberFormat(locale).formatToParts(1.1);
    const decimalPart = parts.find((p) => p.type === 'decimal');
    if (decimalPart?.value) {
      return decimalPart.value;
    }
  } catch {
    // Fallback if formatToParts is unavailable
  }
  return lang === 'fr' || lang === 'de' || lang === 'es' || lang === 'ru' || lang === 'vi'
    ? ','
    : '.';
}

/** Precision settings accepted by locale-aware decimal formatting. */
export interface DecimalFormatOptions {
  readonly minDecimals?: number | undefined;
  readonly maxDecimals?: number | undefined;
  readonly signDisplay?: 'auto' | 'never' | 'always' | 'exceptZero' | undefined;
}

/**
 * Localizes a generic number with explicit Intl options.
 */
export function formatLocalizedNumber(
  value: number,
  lang: SupportedLanguage,
  options?: Intl.NumberFormatOptions,
): string {
  const locale = getLocaleForLanguage(lang);
  return new Intl.NumberFormat(locale, options).format(value);
}

/**
 * Formats a decimal number with customizable decimal precision and sign display.
 */
export function formatLocalizedDecimal(
  value: number,
  lang: SupportedLanguage,
  options?: DecimalFormatOptions,
): string {
  const minDecimals = options?.minDecimals ?? 0;
  const maxDecimals = options?.maxDecimals ?? 2;
  const signDisplay = options?.signDisplay ?? 'auto';

  return formatLocalizedNumber(value, lang, {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
    signDisplay,
  });
}

/**
 * Formats an engine score (centipawns or mate) from the perspective of Red, respecting the active language locale.
 *
 * Examples:
 * - cp 145: "+1,45" in French / German / Russian, "+1.45" in English / Chinese.
 * - cp -80: "-0,80" in French / German / Russian, "-0.80" in English / Chinese.
 * - cp 0: "0,00" in French / German / Russian, "0.00" in English / Chinese.
 * - mate 3: "M3" in all languages.
 * - mate -2: "-M2" in all languages.
 */
export function formatEvaluationScore(
  score: EngineScore | null | undefined,
  lang: SupportedLanguage,
): string {
  if (!score) {
    return formatLocalizedDecimal(0, lang, {
      minDecimals: 2,
      maxDecimals: 2,
      signDisplay: 'never',
    });
  }

  if (score.type === 'mate') {
    return score.formatted;
  }

  // Centipawns normalized in pawns
  let pawns = score.scoreRed;
  // Normalize near-zero values to avoid "-0,00"
  if (Math.abs(pawns) < 0.005) {
    pawns = 0;
  }

  return formatLocalizedDecimal(pawns, lang, {
    minDecimals: 2,
    maxDecimals: 2,
    signDisplay: 'exceptZero',
  });
}

/**
 * Formats an accuracy percentage value (0 to 100), omitting unnecessary decimal places for integers.
 *
 * Examples:
 * - 85.4 -> "85,4" in French, "85.4" in English.
 * - 100 -> "100" in all languages.
 */
export function formatLocalizedPercentage(
  value: number,
  lang: SupportedLanguage,
  maxDecimals: number = 1,
): string {
  const rounded = Math.round(value * Math.pow(10, maxDecimals)) / Math.pow(10, maxDecimals);
  const isInteger = rounded % 1 === 0;

  return formatLocalizedDecimal(rounded, lang, {
    minDecimals: isInteger ? 0 : 1,
    maxDecimals: isInteger ? 0 : maxDecimals,
    signDisplay: 'never',
  });
}

/**
 * Formats a material point differential value (e.g. 0 -> "0", 3 -> "+3", 0.5 -> "+0,5" in fr).
 */
export function formatMaterialDiff(val: number, lang: SupportedLanguage): string {
  const rounded = Math.round(val * 10) / 10;
  if (rounded <= 0) return '0';

  if (rounded % 1 === 0) {
    return `+${rounded.toFixed(0)}`;
  }

  const localizedNum = formatLocalizedDecimal(rounded, lang, {
    minDecimals: 1,
    maxDecimals: 1,
    signDisplay: 'never',
  });

  return `+${localizedNum}`;
}
