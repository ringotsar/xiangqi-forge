/**
 * Persists the analysis-banner dismissal through the shared preference contract.
 *
 * @packageDocumentation
 */
import { ANALYSIS_BANNER_PREFERENCE } from './registry';
import { loadPreference, savePreference } from './preference-storage';

/** Storage key of the analysis banner preference, re-exported for call sites. */
export const ANALYSIS_BANNER_STORAGE_KEY = ANALYSIS_BANNER_PREFERENCE.storageKey;

/** Reads the banner state; anything but a stored flag reads as "not dismissed". */
export function loadAnalysisBanner(): boolean {
  return loadPreference(ANALYSIS_BANNER_PREFERENCE);
}

/** Remembers the banner state for this installation. */
export function saveAnalysisBanner(enabled: boolean): void {
  savePreference(ANALYSIS_BANNER_PREFERENCE, enabled);
}
