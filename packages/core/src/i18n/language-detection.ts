/**
 * Resolves the interface language of a visit from the browser's declared languages.
 *
 * @remarks
 * Pure and platform-free on purpose: this module receives the browser hints as an
 * argument instead of reading `navigator`, so it runs under Node in tests and under
 * Metro in the native applications without a DOM. Storage is not read here either —
 * the caller passes what it found, and this module decides what that means.
 *
 * The resolution has three steps, in this order and no other: the visitor's own
 * choice wins; otherwise the first language the browser declares that matches one of
 * the eight dictionaries; otherwise {@link DEFAULT_LANGUAGE}. A visitor with no
 * `fr`, `en`, `de`, `es`, `ru`, `vi` or Chinese hint is therefore served English
 * rather than a language they may not read.
 *
 * @packageDocumentation
 */
import { DEFAULT_LANGUAGE, SupportedLanguageSchema, type SupportedLanguage } from './types';

/** Region subtags that select the traditional Chinese dictionary. */
const TRADITIONAL_CHINESE_REGIONS = new Set(['tw', 'hk', 'mo']);

/**
 * Maps one browser language tag to a supported language.
 *
 * @param tag A language tag as a browser declares it, for example `fr-CA` or
 * `zh-Hant-HK`. Matching ignores case and accepts the base language alone.
 * @returns The matching supported language, or `null` when the tag names none of
 * them. An empty or malformed tag matches nothing rather than guessing.
 *
 * @remarks
 * Chinese is the only family that needs a rule: the eight dictionaries contain
 * Simplified and Traditional, while browsers declare `zh`, `zh-CN`, `zh-SG`,
 * `zh-Hans`, `zh-Hant`, `zh-TW`, `zh-HK` and their combinations. A script subtag
 * wins when present (`zh-Hant-CN` is Traditional); otherwise the region decides
 * (`zh-HK` is Traditional); a bare `zh` is read as Simplified, which is the more
 * spoken of the two.
 */
export function matchSupportedLanguage(tag: string): SupportedLanguage | null {
  const normalized = tag.trim().toLowerCase();
  if (normalized === '') return null;

  const [base] = normalized.split('-');
  if (base === 'zh') return matchChineseLanguage(normalized);

  // A supported language written with a region (`fr-CA`, `de-AT`) still names
  // French or German: the eight dictionaries are not regional variants.
  const direct = SupportedLanguageSchema.safeParse(base);
  return direct.success ? direct.data : null;
}

/** Chooses between the two Chinese dictionaries from a normalised tag. */
function matchChineseLanguage(normalized: string): SupportedLanguage {
  const subtags = normalized.split('-');
  if (subtags.includes('hant')) return 'zh-TW';
  if (TRADITIONAL_CHINESE_REGIONS.has(subtags[1] ?? '')) return 'zh-TW';
  return 'zh-CN';
}

/** What the startup path knows when it decides which language to display. */
export interface InitialLanguageInput {
  /** Language the visitor chose during an earlier visit, already validated. */
  readonly stored: SupportedLanguage | null;
  /**
   * Languages the browser declares, most preferred first — `navigator.languages`
   * complete with `navigator.language`. Order matters: the first match wins.
   */
  readonly browserLanguages: readonly string[];
}

/**
 * Resolves the language of a visit.
 *
 * @param input The stored choice and the browser's declared languages.
 * @returns The stored choice when there is one, otherwise the first browser hint
 * that names a supported language, otherwise {@link DEFAULT_LANGUAGE}.
 *
 * @example
 * ```ts
 * resolveInitialLanguage({ stored: null, browserLanguages: ['pt-BR', 'zh-Hant-TW'] });
 * // 'zh-TW' — Portuguese is unsupported, the second hint is not
 * ```
 */
export function resolveInitialLanguage(input: InitialLanguageInput): SupportedLanguage {
  if (input.stored !== null) return input.stored;

  for (const tag of input.browserLanguages) {
    const match = matchSupportedLanguage(tag);
    if (match !== null) return match;
  }

  return DEFAULT_LANGUAGE;
}
