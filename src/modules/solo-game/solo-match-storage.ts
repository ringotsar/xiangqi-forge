import { decodeSoloMatchSnapshot, type SoloMatchSnapshot } from '@xiangqi-forge/core/game-mode';

const SUSPENDED_SOLO_STORAGE_SLOT = 'xiangqi-forge_suspended_solo_v1';
const MAX_SERIALIZED_LENGTH = 256_000;

/** Reads a single suspended match, or returns null if it cannot safely be resumed. */
export function loadSuspendedSoloMatch(): SoloMatchSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SUSPENDED_SOLO_STORAGE_SLOT);
    if (!raw || raw.length > MAX_SERIALIZED_LENGTH) return null;
    return decodeSoloMatchSnapshot(JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

/** Returns false if the snapshot is invalid or local storage could not be updated. */
export function saveSuspendedSoloMatch(snapshot: SoloMatchSnapshot): boolean {
  try {
    const validated = decodeSoloMatchSnapshot(snapshot);
    if (!validated) return false;
    window.localStorage.setItem(SUSPENDED_SOLO_STORAGE_SLOT, JSON.stringify(validated));
    return true;
  } catch {
    return false;
  }
}

/** Returns whether removing the saved match succeeded. */
export function clearSuspendedSoloMatch(): boolean {
  try {
    window.localStorage.removeItem(SUSPENDED_SOLO_STORAGE_SLOT);
    return true;
  } catch {
    return false;
  }
}
