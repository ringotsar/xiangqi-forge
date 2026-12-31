/**
 * Per-persona suspended humanVsBot matches (PMB-07, decision D4).
 *
 * @remarks
 * Each preset bot persona owns one slot (`xiangqi-forge_suspended_humanvsbot_v1:<persona>`)
 * holding a wrapper `{ savedAt, snapshot }`: `savedAt` is slot metadata (the
 * v1 snapshot schema is unchanged) used to sort the home entries and to date
 * the start-of-game choice. Slots written under the former `solo` key naming
 * and the former single slot are migrated on first read into the new
 * persona slots (former single slot with `savedAt: 0`, unknown date), then
 * removed. Every read decodes through the core schema, so a corrupt or
 * foreign blob can never be resumed.
 *
 * @packageDocumentation
 */
import {
  decodeHumanVsBotMatchSnapshot,
  type HumanVsBotMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import { BOT_PRESET_DIFFICULTIES } from '@xiangqi-forge/core/solo-game';

const SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT = 'xiangqi-forge_suspended_humanvsbot_v1';
const LEGACY_SUSPENDED_SOLO_STORAGE_SLOT = 'xiangqi-forge_suspended_solo_v1';
const MAX_SERIALIZED_LENGTH = 256_000;

/** The preset bot personas a suspended match can belong to. */
export type SuspendedHumanVsBotPersona = HumanVsBotMatchSnapshot['opponent']['persona'];

// Single source in core (`BOT_PRESET_DIFFICULTIES`): a future persona cannot drift.
const SUSPENDED_PERSONAS: readonly SuspendedHumanVsBotPersona[] = BOT_PRESET_DIFFICULTIES;

/** A suspended match and when it was saved (epoch ms; 0 when migrated unknown). */
export interface SuspendedHumanVsBotMatch {
  snapshot: HumanVsBotMatchSnapshot;
  savedAt: number;
}

function slotForPersona(persona: SuspendedHumanVsBotPersona): string {
  return `${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:${persona}`;
}

function legacySlotForPersona(persona: SuspendedHumanVsBotPersona): string {
  return `${LEGACY_SUSPENDED_SOLO_STORAGE_SLOT}:${persona}`;
}

/** Reads one persona slot without migrating; null when absent or undecodable. */
function readPersonaSlot(persona: SuspendedHumanVsBotPersona): SuspendedHumanVsBotMatch | null {
  try {
    const raw = window.localStorage.getItem(slotForPersona(persona));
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
    const snapshot = decodeHumanVsBotMatchSnapshot(parsed);
    return snapshot && snapshot.opponent.persona === persona ? { snapshot, savedAt: 0 } : null;
  } catch {
    return null;
  }
}

/**
 * Moves former-key slots into the new persona slots (once).
 *
 * @remarks
 * Covers both the per-persona slots written under the legacy `solo` key and
 * the former single slot (migrated with `savedAt: 0`). Best-effort: legacy
 * keys are removed even when their content cannot be decoded, so a poisoned
 * slot does not block every later read. Replayed on every access by design
 * (round-2 review M5): idempotent, exits on the first absent legacy key,
 * and stays correct if a legacy tab writes late.
 */
function migrateLegacySlots(): void {
  try {
    for (const persona of SUSPENDED_PERSONAS) {
      const legacyKey = legacySlotForPersona(persona);
      const raw = window.localStorage.getItem(legacyKey);
      if (!raw) continue;
      if (raw.length <= MAX_SERIALIZED_LENGTH && readPersonaSlot(persona) === null) {
        window.localStorage.setItem(slotForPersona(persona), raw);
      }
      window.localStorage.removeItem(legacyKey);
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_SUSPENDED_SOLO_STORAGE_SLOT);
    if (!legacyRaw) return;
    try {
      if (legacyRaw.length <= MAX_SERIALIZED_LENGTH) {
        const snapshot = decodeHumanVsBotMatchSnapshot(JSON.parse(legacyRaw) as unknown);
        if (snapshot && readPersonaSlot(snapshot.opponent.persona) === null) {
          window.localStorage.setItem(
            slotForPersona(snapshot.opponent.persona),
            JSON.stringify({ savedAt: 0, snapshot }),
          );
        }
      }
    } catch {
      // Corrupt legacy entry: purge it below so it stops shadowing reads.
    }
    window.localStorage.removeItem(LEGACY_SUSPENDED_SOLO_STORAGE_SLOT);
  } catch {
    // Migration is best-effort; reads below simply find no legacy match.
  }
}

/** Reads the suspended match of one persona, or null if none can be resumed. */
export function loadSuspendedHumanVsBotMatch(
  persona: SuspendedHumanVsBotPersona,
): SuspendedHumanVsBotMatch | null {
  migrateLegacySlots();
  return readPersonaSlot(persona);
}

/** Reads every suspended match, most recently saved first. */
export function loadAllSuspendedHumanVsBotMatches(): SuspendedHumanVsBotMatch[] {
  migrateLegacySlots();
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
export function clearSuspendedHumanVsBotMatch(persona: SuspendedHumanVsBotPersona): boolean {
  try {
    migrateLegacySlots();
    window.localStorage.removeItem(slotForPersona(persona));
    return true;
  } catch {
    return false;
  }
}
