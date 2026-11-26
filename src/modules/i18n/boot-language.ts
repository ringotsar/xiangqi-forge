/**
 * Decides which language a visit starts in.
 *
 * @remarks
 * This is the browser-side half of the startup language: it collects the hints the
 * browser declares and the choice an earlier visit left in storage, then delegates
 * the decision to the pure resolver owned by `@xiangqi-forge/core/i18n`.
 *
 * The order is the product's, and it is deliberate: a language the visitor chose is
 * never overridden by the browser's preferences — someone who picked German on an
 * English browser keeps German. Detection only decides for visitors who never
 * chose, and a visitor whose browser names none of the eight dictionaries is served
 * {@link DEFAULT_LANGUAGE} (English) rather than a language they may not read.
 *
 * The detected language is not written to storage. Storing it would turn a browser
 * hint into a choice, and the hint is allowed to change — someone who moves their
 * system to Spanish gets Spanish on the next visit unless they chose otherwise.
 *
 * @packageDocumentation
 */
import { resolveInitialLanguage, type SupportedLanguage } from '@xiangqi-forge/core/i18n';
import { LANGUAGE_PREFERENCE } from '../preferences/registry';
import { loadOptionalPreference } from '../preferences/preference-storage';

/**
 * Languages the browser declares, most preferred first.
 *
 * @returns `navigator.languages` followed by `navigator.language`, duplicates
 * removed. Empty when no navigator exists (tests, server rendering) or when the
 * browser declares nothing.
 */
export function browserLanguages(): string[] {
  if (typeof navigator === 'undefined') return [];

  const declared = Array.isArray(navigator.languages) ? navigator.languages : [];
  const primary = typeof navigator.language === 'string' ? navigator.language : '';
  const ordered = primary === '' ? [...declared] : [...declared, primary];

  return [...new Set(ordered.filter((tag) => tag.trim() !== ''))];
}

/**
 * Resolves the language of this visit.
 *
 * @returns The stored choice when there is one, otherwise the first supported
 * language the browser declares, otherwise `DEFAULT_LANGUAGE` (English).
 */
export function resolveBootLanguage(): SupportedLanguage {
  return resolveInitialLanguage({
    stored: loadOptionalPreference(LANGUAGE_PREFERENCE),
    browserLanguages: browserLanguages(),
  });
}
