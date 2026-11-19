/**
 * Defines the versioned contract shared by every stored user preference.
 *
 * @remarks
 * A preference is described once — identifier, scope, storage key, version,
 * codec and default — and read through the same two pure helpers. The helpers
 * take the storage accessors as arguments, so this module stays free of
 * `window`, `localStorage` and DOM access; the browser adapter lives beside it
 * in `preference-storage.ts`. Portability is decided by {@link PreferenceScope}:
 * `portable` values may one day follow an account, `device` values describe the
 * machine and never leave it.
 *
 * @packageDocumentation
 */
import type { ZodType } from 'zod';

/**
 * Where a preference belongs.
 *
 * @remarks
 * `portable` values are the ones a future profile format could carry; they hold
 * no device limit, no local volume and no machine-bound URL. `device` values
 * describe this installation only.
 */
export type PreferenceScope = 'portable' | 'device';

/** Converts a preference between its stored text and its typed value. */
export interface PreferenceCodec<T> {
  /** Typed value, or `null` when the stored text is absent or invalid. */
  readonly decode: (raw: string) => T | null;
  /** Text written for the value. */
  readonly encode: (value: T) => string;
}

/** Fields every preference exposes without knowing its value type. */
export interface PreferenceEntry {
  /** Stable logical identifier, used by tests and diagnostics. */
  readonly id: string;
  /** Portability of the value. */
  readonly scope: PreferenceScope;
  /** Current storage key. */
  readonly storageKey: string;
  /** Keys read after the current one, for older installations. */
  readonly legacyKeys: readonly string[];
  /** Version of the stored representation of this preference. */
  readonly version: number;
}

/** Complete description of one stored preference. */
export interface PreferenceDescriptor<T> extends PreferenceEntry {
  /** Conversion between stored text and typed value. */
  readonly codec: PreferenceCodec<T>;
  /** Value used when nothing valid is stored. */
  readonly fallback: T;
}

/** Text codec for values stored verbatim, validated by `schema`. */
export function textCodec<T>(schema: ZodType<T>): PreferenceCodec<T> {
  return {
    decode: (raw) => {
      const parsed = schema.safeParse(raw);
      return parsed.success ? parsed.data : null;
    },
    encode: (value) => String(value),
  };
}

/** Codec for booleans stored as `true`/`false`; anything else is invalid. */
export function booleanCodec<T extends boolean = boolean>(): PreferenceCodec<T> {
  return {
    decode: (raw) => {
      if (raw !== 'true' && raw !== 'false') return null;
      return (raw === 'true') as T;
    },
    encode: (value) => String(value),
  };
}

/**
 * Codec for a flag stored as `true`/`false`, with `1`/`0` accepted as legacy.
 *
 * @remarks
 * A value that is neither a flag nor a number is read as `false`, matching the
 * coordinate preference that has always been stored that way, so a corrupted
 * entry cannot silently turn a visible aid back on.
 */
export function flagCodec(): PreferenceCodec<boolean> {
  return {
    decode: (raw) => raw === 'true' || raw === '1',
    encode: (value) => String(value),
  };
}

/** Codec for a number stored as text, validated against `schema`. */
export function numberCodec(schema: ZodType<number>): PreferenceCodec<number> {
  return {
    decode: (raw) => {
      const trimmed = raw.trim();
      if (trimmed === '') return null;
      const value = Number(trimmed);
      if (!Number.isFinite(value)) return null;
      const parsed = schema.safeParse(value);
      return parsed.success ? parsed.data : null;
    },
    encode: (value) => String(value),
  };
}

/** Keys read for a preference, current key first then the legacy ones. */
export function preferenceKeys(entry: PreferenceEntry): readonly string[] {
  return [entry.storageKey, ...entry.legacyKeys];
}

/**
 * Reads a preference, falling back to its default.
 *
 * @remarks
 * The current key wins; the legacy keys are tried in order when it is absent or
 * invalid. A value is only accepted when its codec validates it, so a corrupted
 * entry never reaches the application. `null` is never a valid decoded value:
 * `false` and `0` are, and they are not confused with "nothing stored".
 *
 * @param descriptor Preference being read.
 * @param read Storage accessor, typically `localStorage.getItem`.
 * @returns The stored value, or the descriptor's fallback.
 */
export function readPreference<T>(
  descriptor: PreferenceDescriptor<T>,
  read: (key: string) => string | null,
): T {
  for (const key of preferenceKeys(descriptor)) {
    const raw = read(key);
    if (raw === null) continue;
    const decoded = descriptor.codec.decode(raw);
    if (decoded !== null) return decoded;
  }
  return descriptor.fallback;
}

/**
 * Writes a preference under its current key, never a legacy one.
 *
 * @param descriptor Preference being written.
 * @param value Typed value to store.
 * @param write Storage accessor, typically `localStorage.setItem`.
 */
export function writePreference<T>(
  descriptor: PreferenceDescriptor<T>,
  value: T,
  write: (key: string, encoded: string) => void,
): void {
  write(descriptor.storageKey, descriptor.codec.encode(value));
}
