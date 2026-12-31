/**
 * Per-persona suspended humanVsBot matches (PMB-07, decision D4).
 *
 * @remarks
 * Each preset bot persona owns one slot (`xiangqi-forge_suspended_humanvsbot_v1:<persona>`)
 * holding a wrapper `{ savedAt, snapshot }`: `savedAt` is slot metadata used
 * to date the start-of-game choice (an unreadable stamp reads as unknown).
 * The snapshot is schema v2 (PGN movetext in UCI notation; see
 * `@xiangqi-forge/core/game-mode`). Every read decodes through the core
 * schema, so a corrupt or foreign blob can never be resumed.
 *
 * @packageDocumentation
 */
import {
  decodeHumanVsBotMatchSnapshot,
  type HumanVsBotMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import { BOT_PRESET_DIFFICULTIES } from '@xiangqi-forge/core/solo-game';
import { getPreferenceStorage } from '../preferences/preference-storage';

const SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT = 'xiangqi-forge_suspended_humanvsbot_v1';
const MAX_SERIALIZED_LENGTH = 256_000;

/** The preset bot personas a suspended match can belong to. */
export type SuspendedHumanVsBotPersona = HumanVsBotMatchSnapshot['opponent']['persona'];

// Single source in core (`BOT_PRESET_DIFFICULTIES`): a future persona cannot drift.
const SUSPENDED_PERSONAS: readonly SuspendedHumanVsBotPersona[] = BOT_PRESET_DIFFICULTIES;

/** A suspended match and when it was saved (epoch ms; 0 when the slot carries no readable stamp). */
export interface SuspendedHumanVsBotMatch {
  snapshot: HumanVsBotMatchSnapshot;
  savedAt: number;
}

function slotForPersona(persona: SuspendedHumanVsBotPersona): string {
  return `${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:${persona}`;
}

/** Reads one persona slot; null when absent, oversized or undecodable. */
function readPersonaSlot(persona: SuspendedHumanVsBotPersona): SuspendedHumanVsBotMatch | null {
  try {
    const raw = getPreferenceStorage().getItem(slotForPersona(persona));
    if (!raw || raw.length > MAX_SERIALIZED_LENGTH) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && 'snapshot' in parsed) {
      const wrapper = parsed as { snapshot?: unknown; savedAt?: unknown };
      const snapshot = decodeHumanVsBotMatchSnapshot(wrapper.snapshot);
      if (!snapshot || snapshot.opponent.persona !== persona) return null;
      // Bounded at the storage boundary (round-2 review M1): a corrupt or
      // hand-edited stamp (`1e999`, negative, out of Date range) reads as unknown.
      const rawSavedAt = wrapper.savedAt;
      const savedAt =
        typeof rawSavedAt === 'number' &&
        Number.isFinite(rawSavedAt) &&
        rawSavedAt > 0 &&
        rawSavedAt <= 8.64e15
          ? rawSavedAt
          : 0;
      return { snapshot, savedAt };
    }
    return null;
  } catch {
    return null;
  }
}

/** Reads the suspended match of one persona, or null if none can be resumed. */
export function loadSuspendedHumanVsBotMatch(
  persona: SuspendedHumanVsBotPersona,
): SuspendedHumanVsBotMatch | null {
  return readPersonaSlot(persona);
}

/** Reads every suspended match, most recently saved first. */
export function loadAllSuspendedHumanVsBotMatches(): SuspendedHumanVsBotMatch[] {
  return SUSPENDED_PERSONAS.map(readPersonaSlot)
    .filter((match): match is SuspendedHumanVsBotMatch => match !== null)
    .sort((a, b) => b.savedAt - a.savedAt);
}

/**
 * Saves a match into its persona's slot, stamped with `savedAt`.
 *
 * @returns false if the snapshot is invalid or local storage could not be updated.
 */
export function saveSuspendedHumanVsBotMatch(
  snapshot: HumanVsBotMatchSnapshot,
  savedAt: number = Date.now(),
): boolean {
  try {
    const validated = decodeHumanVsBotMatchSnapshot(snapshot);
    if (!validated) return false;
    getPreferenceStorage().setItem(
      slotForPersona(validated.opponent.persona),
      JSON.stringify({ savedAt, snapshot: validated }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Returns whether removing one persona's saved match succeeded. */
export function clearSuspendedHumanVsBotMatch(persona: SuspendedHumanVsBotPersona): boolean {
  try {
    getPreferenceStorage().removeItem(slotForPersona(persona));
    return true;
  } catch {
    return false;
  }
}
