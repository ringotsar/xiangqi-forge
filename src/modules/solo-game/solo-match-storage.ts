/**
 * Per-persona suspended solo matches (PMB-07, decision D4).
 *
 * @remarks
 * Each preset bot persona owns one slot (`xiangqi-forge_suspended_solo_v1:<persona>`)
 * holding a wrapper `{ savedAt, snapshot }`: `savedAt` is slot metadata (the
 * v1 snapshot schema is unchanged) used to sort the home entries and to date
 * the start-of-game choice. The former single slot is migrated on first read
 * into its persona's slot with `savedAt: 0` (unknown date), then removed.
 * Every read decodes through the core schema, so a corrupt or foreign blob
 * can never be resumed.
 *
 * @packageDocumentation
 */
import { decodeSoloMatchSnapshot, type SoloMatchSnapshot } from '@xiangqi-forge/core/game-mode';

const SUSPENDED_SOLO_STORAGE_SLOT = 'xiangqi-forge_suspended_solo_v1';
const MAX_SERIALIZED_LENGTH = 256_000;

/** The preset bot personas a suspended match can belong to. */
export type SuspendedSoloPersona = SoloMatchSnapshot['opponent']['persona'];

const SUSPENDED_PERSONAS: readonly SuspendedSoloPersona[] = ['easy', 'medium', 'hard', 'expert'];

/** A suspended match and when it was saved (epoch ms; 0 when migrated unknown). */
export interface SuspendedSoloMatch {
  snapshot: SoloMatchSnapshot;
  savedAt: number;
}

function slotForPersona(persona: SuspendedSoloPersona): string {
  return `${SUSPENDED_SOLO_STORAGE_SLOT}:${persona}`;
}

/** Reads one persona slot without migrating; null when absent or undecodable. */
function readPersonaSlot(persona: SuspendedSoloPersona): SuspendedSoloMatch | null {
  try {
    const raw = window.localStorage.getItem(slotForPersona(persona));
    if (!raw || raw.length > MAX_SERIALIZED_LENGTH) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && 'snapshot' in parsed) {
      const wrapper = parsed as { snapshot?: unknown; savedAt?: unknown };
      const snapshot = decodeSoloMatchSnapshot(wrapper.snapshot);
      if (!snapshot || snapshot.opponent.persona !== persona) return null;
      return {
        snapshot,
        savedAt: typeof wrapper.savedAt === 'number' ? wrapper.savedAt : 0,
      };
    }
    const snapshot = decodeSoloMatchSnapshot(parsed);
    return snapshot && snapshot.opponent.persona === persona ? { snapshot, savedAt: 0 } : null;
  } catch {
    return null;
  }
}

/**
 * Moves the former single-slot match into its persona's slot (once).
 *
 * @remarks
 * Best-effort: the legacy key is removed even when its content cannot be
 * decoded, so a poisoned slot does not block every later read.
 */
function migrateLegacySlot(): void {
  try {
    const raw = window.localStorage.getItem(SUSPENDED_SOLO_STORAGE_SLOT);
    if (!raw) return;
    if (raw.length <= MAX_SERIALIZED_LENGTH) {
      const snapshot = decodeSoloMatchSnapshot(JSON.parse(raw) as unknown);
      if (snapshot && readPersonaSlot(snapshot.opponent.persona) === null) {
        window.localStorage.setItem(
          slotForPersona(snapshot.opponent.persona),
          JSON.stringify({ savedAt: 0, snapshot }),
        );
      }
    }
    window.localStorage.removeItem(SUSPENDED_SOLO_STORAGE_SLOT);
  } catch {
    // Migration is best-effort; reads below simply find no legacy match.
  }
}

/** Reads the suspended match of one persona, or null if none can be resumed. */
export function loadSuspendedSoloMatch(persona: SuspendedSoloPersona): SuspendedSoloMatch | null {
  migrateLegacySlot();
  return readPersonaSlot(persona);
}

/** Reads every suspended match, most recently saved first. */
export function loadAllSuspendedSoloMatches(): SuspendedSoloMatch[] {
  migrateLegacySlot();
  return SUSPENDED_PERSONAS.map(readPersonaSlot)
    .filter((match): match is SuspendedSoloMatch => match !== null)
    .sort((a, b) => b.savedAt - a.savedAt);
}

/**
 * Saves a match into its persona's slot, stamped with `savedAt`.
 *
 * @returns false if the snapshot is invalid or local storage could not be updated.
 */
export function saveSuspendedSoloMatch(
  snapshot: SoloMatchSnapshot,
  savedAt: number = Date.now(),
): boolean {
  try {
    const validated = decodeSoloMatchSnapshot(snapshot);
    if (!validated) return false;
    window.localStorage.setItem(
      slotForPersona(validated.opponent.persona),
      JSON.stringify({ savedAt, snapshot: validated }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Returns whether removing one persona's saved match succeeded. */
export function clearSuspendedSoloMatch(persona: SuspendedSoloPersona): boolean {
  try {
    migrateLegacySlot();
    window.localStorage.removeItem(slotForPersona(persona));
    return true;
  } catch {
    return false;
  }
}
